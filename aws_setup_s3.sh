#!/bin/bash
# Sets up an S3 bucket for Video Gen Studio's file storage (images + audio),
# and writes the resulting values straight into backend/.env on this machine.
#
# Run this in your own Mac Terminal, where `aws` is already logged in --
# NOT anywhere else. Nothing here is sent anywhere except to AWS itself.
#
# Before running: check the two settings below, then run:
#   bash aws_setup_s3.sh

set -e
export AWS_PAGER=""

# ---- Change these if you want ----------------------------------------
AWS_REGION="us-east-1"
BUCKET_PREFIX="video-gen-studio"
# ------------------------------------------------------------------------

ENV_FILE="$(cd "$(dirname "$0")" && pwd)/backend/.env"
IAM_USER_NAME="video-gen-studio-app"
POLICY_NAME="video-gen-studio-s3-access"

if [ ! -f "$ENV_FILE" ]; then
  echo "Can't find $ENV_FILE -- is this being run on the machine with the project folder?"
  exit 1
fi

echo "Checking your AWS login..."
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "Using AWS account $ACCOUNT_ID"

# Bucket names must be globally unique across ALL of AWS, so we tack your
# account ID onto the end -- no need to think of a name yourself.
BUCKET_NAME="${BUCKET_PREFIX}-${ACCOUNT_ID}"

echo "Creating bucket: $BUCKET_NAME (region: $AWS_REGION)"
if [ "$AWS_REGION" = "us-east-1" ]; then
  aws s3api create-bucket --bucket "$BUCKET_NAME" --region "$AWS_REGION"
else
  aws s3api create-bucket --bucket "$BUCKET_NAME" --region "$AWS_REGION" \
    --create-bucket-configuration LocationConstraint="$AWS_REGION"
fi

echo "Keeping the bucket private (the app uses temporary signed links instead of making files public)"
aws s3api put-public-access-block --bucket "$BUCKET_NAME" --public-access-block-configuration \
  BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true

echo "Allowing your website to load images/audio from the bucket in a browser (CORS)"
cat > /tmp/vgp-cors.json <<CORSEOF
{
  "CORSRules": [
    {
      "AllowedOrigins": ["http://localhost:3000", "https://*.up.railway.app"],
      "AllowedMethods": ["GET", "HEAD"],
      "AllowedHeaders": ["*"],
      "MaxAgeSeconds": 3000
    }
  ]
}
CORSEOF
aws s3api put-bucket-cors --bucket "$BUCKET_NAME" --cors-configuration file:///tmp/vgp-cors.json

echo "Creating a narrow permission (only this bucket, nothing else in your AWS account)"
cat > /tmp/vgp-policy.json <<POLEOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::${BUCKET_NAME}/*"
    },
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::${BUCKET_NAME}"
    }
  ]
}
POLEOF

POLICY_ARN=$(aws iam create-policy --policy-name "$POLICY_NAME" \
  --policy-document file:///tmp/vgp-policy.json --query 'Policy.Arn' --output text 2>/dev/null) || true
if [ -z "$POLICY_ARN" ]; then
  echo "(a policy with this name already exists, reusing it)"
  POLICY_ARN=$(aws iam list-policies --scope Local \
    --query "Policies[?PolicyName=='${POLICY_NAME}'].Arn" --output text)
fi

echo "Creating a dedicated login for the app (separate from your own AWS login)"
aws iam create-user --user-name "$IAM_USER_NAME" 2>/dev/null || echo "(user already exists, continuing)"
aws iam attach-user-policy --user-name "$IAM_USER_NAME" --policy-arn "$POLICY_ARN"

echo "Creating an access key for that login"
KEY_JSON=$(aws iam create-access-key --user-name "$IAM_USER_NAME")
ACCESS_KEY_ID=$(echo "$KEY_JSON" | python3 -c "import json,sys; print(json.load(sys.stdin)['AccessKey']['AccessKeyId'])")
SECRET_KEY=$(echo "$KEY_JSON" | python3 -c "import json,sys; print(json.load(sys.stdin)['AccessKey']['SecretAccessKey'])")

echo "Writing the new values into backend/.env"
# Drop any old S3_* lines and the now-unused ENCRYPTION_KEY line, then add fresh ones.
grep -v -E '^(S3_|ENCRYPTION_KEY=)' "$ENV_FILE" > "${ENV_FILE}.tmp" && mv "${ENV_FILE}.tmp" "$ENV_FILE"
cat >> "$ENV_FILE" <<ENVEOF
S3_ENDPOINT_URL=
S3_REGION=${AWS_REGION}
S3_BUCKET=${BUCKET_NAME}
S3_ACCESS_KEY_ID=${ACCESS_KEY_ID}
S3_SECRET_ACCESS_KEY=${SECRET_KEY}
S3_PUBLIC_URL_BASE=
ENVEOF

rm -f /tmp/vgp-cors.json /tmp/vgp-policy.json

echo ""
echo "Done."
echo "Bucket:  $BUCKET_NAME"
echo "Region:  $AWS_REGION"
echo "backend/.env has been updated -- nothing else to copy or paste."
echo "Restart start.sh to pick up the new values."
