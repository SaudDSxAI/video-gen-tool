import json, random, os

random.seed(11)

A_TRUE, B_TRUE, C_TRUE = 0.55, -2.0, 9.0
xs = [0.5,1.3,2.0,2.8,3.5,4.2,5.0,5.8,6.5,7.3,8.0,8.8,9.5]
pts = []
for x in xs:
    y_true = A_TRUE*x*x + B_TRUE*x + C_TRUE
    noise = random.uniform(-1.3,1.3)
    y = y_true + noise
    pts.append({"x":x,"y":round(y,3),"y_true":round(y_true,3)})

def solve3(M, v):
    A = [row[:] + [v[i]] for i,row in enumerate(M)]
    n = 3
    for i in range(n):
        piv = max(range(i,n), key=lambda r: abs(A[r][i]))
        A[i], A[piv] = A[piv], A[i]
        for r in range(i+1,n):
            f = A[r][i]/A[i][i]
            for c in range(i,n+1):
                A[r][c] -= f*A[i][c]
    beta = [0,0,0]
    for i in range(n-1,-1,-1):
        s = A[i][n]
        for c in range(i+1,n):
            s -= A[i][c]*beta[c]
        beta[i] = s/A[i][i]
    return beta

def solve2(M, v):
    det = M[0][0]*M[1][1]-M[0][1]*M[1][0]
    b0 = (v[0]*M[1][1]-M[0][1]*v[1])/det
    b1 = (M[0][0]*v[1]-v[0]*M[1][0])/det
    return [b0,b1]

n = len(pts)
sx = sum(p["x"] for p in pts); sx2 = sum(p["x"]**2 for p in pts)
sx3 = sum(p["x"]**3 for p in pts); sx4 = sum(p["x"]**4 for p in pts)
sy = sum(p["y"] for p in pts); sxy = sum(p["x"]*p["y"] for p in pts)
sx2y = sum((p["x"]**2)*p["y"] for p in pts)

M1 = [[sx2, sx],[sx, n]]
v1 = [sxy, sy]
m_lin, b_lin = solve2(M1, v1)

M2 = [[sx4, sx3, sx2],[sx3, sx2, sx],[sx2, sx, n]]
v2 = [sx2y, sxy, sy]
a_fit, b_fit, c_fit = solve3(M2, v2)

def line_y(x): return m_lin*x+b_lin
def quad_y(x): return a_fit*x*x+b_fit*x+c_fit

for p in pts:
    p["line_y"] = round(line_y(p["x"]),3)
    p["quad_y"] = round(quad_y(p["x"]),3)
    p["line_err"] = round(p["y"]-p["line_y"],3)
    p["quad_err"] = round(p["y"]-p["quad_y"],3)

rmse_line = (sum((p["line_err"])**2 for p in pts)/n)**0.5
rmse_quad = (sum((p["quad_err"])**2 for p in pts)/n)**0.5

XMIN,XMAX = 0,10
curve_samples = []
nseg = 40
for i in range(nseg+1):
    x = XMIN + (XMAX-XMIN)*i/nseg
    curve_samples.append({"x":round(x,3),"line_y":round(line_y(x),3),"quad_y":round(quad_y(x),3)})

PX = 9.8
pred_line = line_y(PX); pred_quad = quad_y(PX)

plan = {
    "m_lin": round(m_lin,4), "b_lin": round(b_lin,4),
    "a_fit": round(a_fit,4), "b_fit": round(b_fit,4), "c_fit": round(c_fit,4),
    "rmse_line": round(rmse_line,3), "rmse_quad": round(rmse_quad,3),
    "points": pts,
    "curve": curve_samples,
    "domain": {"xmin":XMIN,"xmax":XMAX,"ymin":round(min(p["y"] for p in pts)-2,2),"ymax":round(max(p["y"] for p in pts)+2,2)},
    "predict": {"x":PX, "y_line":round(pred_line,3), "y_quad":round(pred_quad,3)},
    "ev": {
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "dot_start":0.9,"dot_gap":0.14,"dot_dur":0.16,
        "line_in":2.9,"line_dur":1.0,
        "lineerr_in":4.0,"lineerr_dur":0.6,
        "linelabel_in":4.1,"linelabel_dur":0.4,
        "quad_in":5.0,"quad_dur":1.1,
        "quaderr_in":6.3,"quaderr_dur":0.6,
        "quadlabel_in":6.4,"quadlabel_dur":0.4,
        "cards_in":6.9,"card_dur":0.4,
        "predict_in":7.8,"predict_dur":0.5
    },
    "TOTAL": 9.0
}
os.makedirs("public/dt_regression3", exist_ok=True)
with open("public/dt_regression3/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("rmse_line", rmse_line, "rmse_quad", rmse_quad)
print("a_fit,b_fit,c_fit", a_fit, b_fit, c_fit)
