import json

durations = {
    "dt_regression": 24.75,
    "dt_regression2": 20.85,
    "dt_regression3": 23.50,
    "dt_regression4": 22.25,
    "dt_regression5": 15.95,
    "dt_regression6": 21.15,
    "dt_regression7": 17.65,
    "dt_regression8": 18.50,
    "dt_regression9": 27.55,
}

for slug, real_dur in durations.items():
    path = f"public/{slug}/plan.json"
    plan = json.load(open(path))
    old_total = plan["TOTAL"]
    scale = real_dur / old_total
    new_ev = {}
    for k, v in plan["ev"].items():
        new_ev[k] = round(v * scale, 4)
    plan["ev"] = new_ev
    plan["TOTAL"] = real_dur
    json.dump(plan, open(path, "w"), indent=1)
    print(slug, "old_total", old_total, "scale", round(scale,3), "new_total", real_dur)
