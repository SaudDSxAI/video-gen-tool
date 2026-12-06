import json, random, os, math

random.seed(44)

# true boundary near x=5.5: class0 below, class1 above, with overlap/noise for realism
pts = []
for _ in range(9):
    x = random.uniform(1.0, 5.6)
    pts.append({"x": round(x,2), "label": 0})
for _ in range(9):
    x = random.uniform(5.2, 10.0)
    pts.append({"x": round(x,2), "label": 1})
pts.sort(key=lambda p: p["x"])

def sigmoid(z):
    if z < -60: return 0.0
    if z > 60: return 1.0
    return 1.0/(1.0+math.exp(-z))

# fit logistic regression (1 feature + intercept) via gradient descent on BCE loss
xs = [p["x"] for p in pts]
xmean = sum(xs)/len(xs)
xstd = (sum((x-xmean)**2 for x in xs)/len(xs))**0.5
xs_n = [(x-xmean)/xstd for x in xs]  # standardize for stable gradient descent

m, b = 0.0, 0.0
lr = 0.3
n = len(pts)
for it in range(4000):
    grad_m = 0.0; grad_b = 0.0
    for i,p in enumerate(pts):
        pred = sigmoid(m*xs_n[i] + b)
        err = pred - p["label"]
        grad_m += err * xs_n[i]
        grad_b += err
    m -= lr * grad_m / n
    b -= lr * grad_b / n

# convert back from standardized space to real x space: m*( (x-xmean)/xstd ) + b = (m/xstd)*x + (b - m*xmean/xstd)
M_real = m/xstd
B_real = b - m*xmean/xstd

def predict_prob(x):
    return sigmoid(M_real*x + B_real)

for p in pts:
    p["prob"] = round(predict_prob(p["x"]),4)

boundary_x = -B_real/M_real  # where prob = 0.5

curve = []
XMIN,XMAX = 0,11
nseg=60
for i in range(nseg+1):
    x = XMIN + (XMAX-XMIN)*i/nseg
    curve.append({"x":round(x,3),"p":round(predict_prob(x),4)})

PX = 7.0
p_pred = predict_prob(PX)

plan = {
    "M": round(M_real,4), "B": round(B_real,4),
    "boundary_x": round(boundary_x,3),
    "points": pts,
    "curve": curve,
    "domain": {"xmin":XMIN,"xmax":XMAX},
    "predict": {"x":PX, "prob":round(p_pred,4), "cls": 1 if p_pred>=0.5 else 0},
    "ev": {
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "dot_start":0.9,"dot_gap":0.1,"dot_dur":0.14,
        "curve_in":2.9,"curve_dur":1.2,
        "boundary_in":4.3,"boundary_dur":0.5,
        "cards_in":5.0,"card_dur":0.4,
        "predict_in":6.0,"predict_dur":0.6
    },
    "TOTAL": 7.3
}
os.makedirs("public/dt_regression6", exist_ok=True)
with open("public/dt_regression6/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("M",M_real,"B",B_real,"boundary",boundary_x,"pred@",PX,p_pred)
