import json, random

random.seed(7)
M1, M2, B = 1.5, 2.0, 5.0

# scattered (x1,x2) inputs, realistic small dataset
raw = [(1,1),(2,1.5),(1.5,3),(3,2),(2.5,4),(4,1),(4,3.5),(3,5),(5,2.5),(1,5),(5,5),(0.5,2.5)]
points = []
for x1,x2 in raw:
    y_true = M1*x1 + M2*x2 + B
    noise = random.uniform(-1.4,1.4)
    y = y_true + noise
    points.append({"x1":x1,"x2":x2,"y":round(y,2),"y_true":round(y_true,2),"err":round(y-y_true,2)})

# plane corners over the x1,x2 domain (flat plane, mathematically exact)
X1MIN,X1MAX = 0,6
X2MIN,X2MAX = 0,6
def plane_y(x1,x2): return M1*x1+M2*x2+B
corners = [
    {"x1":X1MIN,"x2":X2MIN,"y":plane_y(X1MIN,X2MIN)},
    {"x1":X1MAX,"x2":X2MIN,"y":plane_y(X1MAX,X2MIN)},
    {"x1":X1MAX,"x2":X2MAX,"y":plane_y(X1MAX,X2MAX)},
    {"x1":X1MIN,"x2":X2MAX,"y":plane_y(X1MIN,X2MAX)},
]

# prediction example
PX1,PX2 = 6.5, 4.0
PY = M1*PX1 + M2*PX2 + B

plan = {
    "M1":M1,"M2":M2,"B":B,
    "points":points,
    "corners":corners,
    "domain":{"x1min":X1MIN,"x1max":X1MAX,"x2min":X2MIN,"x2max":X2MAX},
    "predict":{"x1":PX1,"x2":PX2,"y":round(PY,2)},
    "ev":{
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "orbit_in":0.9,"orbit_dur":2.6,
        "dot_start":1.0,"dot_gap":0.18,"dot_dur":0.18,
        "plane_in":3.9,"plane_dur":1.0,
        "err_in":5.2,"err_dur":0.5,
        "cardM1_in":5.8,"cardM2_in":6.2,"cardB_in":6.6,"card_dur":0.4,
        "predict_in":7.4,"predict_dur":0.5,
        "limit_in":8.3,"limit_dur":0.5
    },
    "TOTAL":9.6
}
out_path = "public/dt_regression2/plan.json"
import os
os.makedirs(os.path.dirname(out_path), exist_ok=True)
with open(out_path,"w") as f:
    json.dump(plan,f,indent=1)
print("wrote", out_path)
print("check: M1*PX1+M2*PX2+B =", PY)
