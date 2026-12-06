import json, random, os

random.seed(21)

A_TRUE, B_TRUE, C_TRUE = 0.5, -1.8, 8.5
xs = [0.5,1.2,1.9,2.6,3.3,4.0,4.7,5.4,6.1,6.8,7.5,8.2,8.9]
pts = []
for x in xs:
    y_true = A_TRUE*x*x + B_TRUE*x + C_TRUE
    noise = random.uniform(-1.1,1.1)
    y = y_true + noise
    pts.append({"x":round(x,3),"y":round(y,3),"y_true":round(y_true,3)})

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

DEG = 8  # degree-5 polynomial -> 6 coefficients (c0..c5)
NC = DEG+1

def design_row(x):
    return [x**k for k in range(NC)]

# build normal equations X^T X beta = X^T y
XtX = [[0.0]*NC for _ in range(NC)]
Xty = [0.0]*NC
for p in pts:
    row = design_row(p["x"])
    for i in range(NC):
        Xty[i] += row[i]*p["y"]
        for j in range(NC):
            XtX[i][j] += row[i]*row[j]

# unregularized (overfit) fit
beta_over = solveN([r[:] for r in XtX], Xty[:])

# ridge fit: add lambda to diagonal (not regularizing the intercept term c0)
LAM = 25.0
XtX_ridge = [r[:] for r in XtX]
for i in range(1, NC):
    XtX_ridge[i][i] += LAM
beta_ridge = solveN(XtX_ridge, Xty[:])

def poly_val(beta, x):
    return sum(beta[k]*(x**k) for k in range(NC))

for p in pts:
    p["over_y"] = round(poly_val(beta_over, p["x"]),3)
    p["ridge_y"] = round(poly_val(beta_ridge, p["x"]),3)

rmse_over = (sum((p["y"]-p["over_y"])**2 for p in pts)/len(pts))**0.5
rmse_ridge = (sum((p["y"]-p["ridge_y"])**2 for p in pts)/len(pts))**0.5

XMIN,XMAX = 0,9.4
curve = []
nseg = 60
for i in range(nseg+1):
    x = XMIN + (XMAX-XMIN)*i/nseg
    curve.append({"x":round(x,3), "over_y":round(poly_val(beta_over,x),3), "ridge_y":round(poly_val(beta_ridge,x),3)})

# unseen test point, between data points, to show overfit swings wildly off the true pattern
PX = 9.3
true_y = A_TRUE*PX*PX + B_TRUE*PX + C_TRUE
over_y = poly_val(beta_over, PX)
ridge_y = poly_val(beta_ridge, PX)

plan = {
    "lambda": LAM,
    "beta_over": [round(b,4) for b in beta_over],
    "beta_ridge": [round(b,4) for b in beta_ridge],
    "rmse_over": round(rmse_over,3), "rmse_ridge": round(rmse_ridge,3),
    "points": pts,
    "curve": curve,
    "domain": {"xmin":XMIN,"xmax":XMAX,
               "ymin": round(min(min(c["over_y"],c["ridge_y"]) for c in curve)-2,2),
               "ymax": round(max(max(c["over_y"],c["ridge_y"]) for c in curve)+2,2)},
    "predict": {"x":PX, "y_true":round(true_y,3), "y_over":round(over_y,3), "y_ridge":round(ridge_y,3)},
    "ev": {
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "dot_start":0.9,"dot_gap":0.14,"dot_dur":0.16,
        "over_in":2.8,"over_dur":1.1,
        "overlabel_in":3.0,"overlabel_dur":0.4,
        "ridge_in":4.4,"ridge_dur":1.1,
        "ridgelabel_in":4.6,"ridgelabel_dur":0.4,
        "cards_in":6.0,"card_dur":0.4,
        "predict_in":7.0,"predict_dur":0.6
    },
    "TOTAL": 8.3
}
os.makedirs("public/dt_regression4", exist_ok=True)
with open("public/dt_regression4/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("rmse_over", rmse_over, "rmse_ridge", rmse_ridge)
print("predict X=",PX,"true=",true_y,"over=",over_y,"ridge=",ridge_y)
