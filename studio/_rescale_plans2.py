import json

durations = {
    "dt_regression": 20.15,
    "dt_regression2": 15.30,
    "dt_regression3": 17.70,
    "dt_regression4": 16.05,
    "dt_regression6": 19.10,
    "dt_regression9": 24.00,
}

for slug, real_dur in durations.items():
    path = f"public/{slug}/plan.json"
    plan = json.load(open(path))
    old_total = plan["TOTAL"]
    scale = real_dur / old_total
    new_ev = {k: round(v * scale, 4) for k, v in plan["ev"].items()}
    plan["ev"] = new_ev
    plan["TOTAL"] = real_dur
    json.dump(plan, open(path, "w"), indent=1)
    print(slug, "old_total", old_total, "scale", round(scale,3), "new_total", real_dur)
