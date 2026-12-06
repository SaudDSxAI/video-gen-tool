import json, os

rows = [
    {"name":"Linear Regression","use":"one input, straight-line pattern"},
    {"name":"Multiple Linear","use":"several inputs, still a flat relationship"},
    {"name":"Polynomial","use":"one input, but the pattern curves"},
    {"name":"Ridge","use":"many inputs, model overfitting the noise"},
    {"name":"Lasso","use":"many inputs, want the useless ones dropped"},
    {"name":"Logistic","use":"predicting yes/no, not a number"},
    {"name":"Decision Tree","use":"chunky, non-linear pattern, easy to explain"},
    {"name":"Random Forest","use":"same as tree, but steadier and less noisy"},
]

row_start = 0.6
row_gap = 0.55
row_dur = 0.45
ev = {
    "panel_in":0.0,"panel_dur":0.5,
    "tag_in":0.1,"title_in":0.2,
    "row_start": row_start, "row_gap": row_gap, "row_dur": row_dur,
    "end_in": row_start + row_gap*len(rows) + 0.4, "end_dur": 0.6
}
total = ev["end_in"] + ev["end_dur"] + 1.0

plan = {"rows": rows, "ev": ev, "TOTAL": round(total,2)}
os.makedirs("public/dt_regression9", exist_ok=True)
with open("public/dt_regression9/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("TOTAL", plan["TOTAL"])
