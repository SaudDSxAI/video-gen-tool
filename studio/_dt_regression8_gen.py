import json, random, os

random.seed(66)

def true_fn(x):
    if x < 3: return 3.0
    if x < 6: return 8.0
    if x < 8: return 4.0
    return 10.0

xs = sorted(random.uniform(0.2,9.8) for _ in range(26))
pts = [{"x":round(x,3),"y":round(true_fn(x)+random.uniform(-0.9,0.9),3)} for x in xs]

def sse(vals):
    if not vals: return 0.0
    m = sum(vals)/len(vals)
    return sum((v-m)**2 for v in vals)

class Node:
    def __init__(self, pts, depth):
        self.pts = pts; self.depth = depth
        self.split = None; self.left = None; self.right = None
        self.mean = sum(p["y"] for p in pts)/len(pts)

def build(node, max_depth, min_size):
    if node.depth >= max_depth or len(node.pts) < min_size*2:
        return
    xs_sorted = sorted(set(p["x"] for p in node.pts))
    best = None
    for i in range(len(xs_sorted)-1):
        thresh = (xs_sorted[i]+xs_sorted[i+1])/2
        left = [p["y"] for p in node.pts if p["x"] <= thresh]
        right = [p["y"] for p in node.pts if p["x"] > thresh]
        if len(left) < min_size or len(right) < min_size: continue
        cost = sse(left)+sse(right)
        if best is None or cost < best[0]:
            best = (cost, thresh)
    if best is None: return
    node.split = best[1]
    node.left = Node([p for p in node.pts if p["x"] <= node.split], node.depth+1)
    node.right = Node([p for p in node.pts if p["x"] > node.split], node.depth+1)
    build(node.left, max_depth, min_size)
    build(node.right, max_depth, min_size)

def predict(node, x):
    while node.split is not None:
        node = node.left if x <= node.split else node.right
    return node.mean

# single deep (overfit) tree on all the data
single_root = Node(pts, 0)
build(single_root, max_depth=6, min_size=1)

# random forest: N bootstrap-resampled trees, moderate depth
N_TREES = 7
forest = []
for i in range(N_TREES):
    sample = [random.choice(pts) for _ in range(len(pts))]  # bootstrap resample (with replacement)
    root = Node(sample, 0)
    build(root, max_depth=3, min_size=2)
    forest.append(root)

def forest_predict(x):
    return sum(predict(t, x) for t in forest)/len(forest)

XMIN,XMAX = 0,10
nseg=70
curve = []
for i in range(nseg+1):
    x = XMIN+(XMAX-XMIN)*i/nseg
    curve.append({"x":round(x,3),"single":round(predict(single_root,x),3),"forest":round(forest_predict(x),3),"true":round(true_fn(x),3)})

rmse_single = (sum((c["single"]-c["true"])**2 for c in curve)/len(curve))**0.5
rmse_forest = (sum((c["forest"]-c["true"])**2 for c in curve)/len(curve))**0.5

PX = 6.9
pred_single = predict(single_root, PX)
pred_forest = forest_predict(PX)
true_px = true_fn(PX)

plan = {
    "points": pts,
    "curve": curve,
    "n_trees": N_TREES,
    "rmse_single": round(rmse_single,3), "rmse_forest": round(rmse_forest,3),
    "domain": {"xmin":XMIN,"xmax":XMAX,"ymin":0,"ymax":12},
    "predict": {"x":PX, "true":round(true_px,3), "single":round(pred_single,3), "forest":round(pred_forest,3)},
    "ev": {
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "dot_start":0.9,"dot_gap":0.07,"dot_dur":0.12,
        "single_in":3.0,"single_dur":1.1,
        "singlelabel_in":3.2,"singlelabel_dur":0.4,
        "forest_in":4.6,"forest_dur":1.1,
        "forestlabel_in":4.8,"forestlabel_dur":0.4,
        "cards_in":6.2,"card_dur":0.4,
        "predict_in":7.1,"predict_dur":0.6
    },
    "TOTAL": 8.2
}
os.makedirs("public/dt_regression8", exist_ok=True)
with open("public/dt_regression8/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("rmse_single",rmse_single,"rmse_forest",rmse_forest)
print("pred@",PX,"true",true_px,"single",pred_single,"forest",pred_forest)
