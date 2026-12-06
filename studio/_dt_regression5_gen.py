import json, random, os

random.seed(33)
P = 5  # 5 candidate features
N = 40
BETA_TRUE = [3.0, -2.0, 0.0, 0.0, 0.0]  # only feature 1 and 2 truly matter
B0_TRUE = 4.0

names = ["X1","X2","X3","X4","X5"]

raw_X = []
raw_y = []
for _ in range(N):
    row = [random.uniform(-3,3) for _ in range(P)]
    y = B0_TRUE + sum(BETA_TRUE[j]*row[j] for j in range(P)) + random.uniform(-1.2,1.2)
    raw_X.append(row)
    raw_y.append(y)

# standardize features (mean 0, unit variance) and center y -> simplifies ridge/lasso math (no intercept needed)
means = [sum(r[j] for r in raw_X)/N for j in range(P)]
stds = []
for j in range(P):
    var = sum((r[j]-means[j])**2 for r in raw_X)/N
    stds.append(var**0.5)
Xs = [[(r[j]-means[j])/stds[j] for j in range(P)] for r in raw_X]
ybar = sum(raw_y)/N
ys = [y-ybar for y in raw_y]

def solveN(M, v):
    n = len(v)
    A = [row[:] + [v[i]] for i,row in enumerate(M)]
    for i in range(n):
        piv = max(range(i,n), key=lambda r: abs(A[r][i]))
        A[i], A[piv] = A[piv], A[i]
        for r in range(i+1,n):
            f = A[r][i]/A[i][i]
            for c in range(i,n+1):
                A[r][c] -= f*A[i][c]
    beta = [0]*n
    for i in range(n-1,-1,-1):
        s = A[i][n]
        for c in range(i+1,n):
            s -= A[i][c]*beta[c]
        beta[i] = s/A[i][i]
    return beta

# Ridge (closed form): (X^T X + lam*I) beta = X^T y
XtX = [[sum(Xs[r][i]*Xs[r][j] for r in range(N)) for j in range(P)] for i in range(P)]
Xty = [sum(Xs[r][i]*ys[r] for r in range(N)) for i in range(P)]
LAM_RIDGE = 8.0
XtX_ridge = [row[:] for row in XtX]
for i in range(P): XtX_ridge[i][i] += LAM_RIDGE
beta_ridge = solveN(XtX_ridge, Xty[:])

# Lasso via coordinate descent (soft-thresholding), standard algorithm
def soft(z, g):
    if z > g: return z-g
    if z < -g: return z+g
    return 0.0

LAM_LASSO = 18.0
beta_lasso = [0.0]*P
zj = [sum(Xs[r][j]**2 for r in range(N)) for j in range(P)]
for it in range(200):
    for j in range(P):
        resid_partial = [ys[r] - sum(Xs[r][k]*beta_lasso[k] for k in range(P) if k != j) for r in range(N)]
        rho_j = sum(Xs[r][j]*resid_partial[r] for r in range(N))
        beta_lasso[j] = soft(rho_j, LAM_LASSO) / zj[j] if zj[j] != 0 else 0.0

plan = {
    "names": names,
    "beta_true": BETA_TRUE,
    "beta_ridge": [round(b,4) for b in beta_ridge],
    "beta_lasso": [round(b,4) for b in beta_lasso],
    "lam_ridge": LAM_RIDGE, "lam_lasso": LAM_LASSO,
    "ev": {
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "ridge_start":1.0,"ridge_gap":0.35,"ridge_dur":0.4,
        "lasso_start":3.3,"lasso_gap":0.35,"lasso_dur":0.4,
        "zero_in":5.8,"zero_dur":0.6,
        "cards_in":6.6,"card_dur":0.5
    },
    "TOTAL": 7.8
}
os.makedirs("public/dt_regression5", exist_ok=True)
with open("public/dt_regression5/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("ridge", plan["beta_ridge"])
print("lasso", plan["beta_lasso"])
