import json, random, os

random.seed(55)

def true_fn(x):
    if x < 3: return 3.0
    if x < 6: return 8.0
    if x < 8: return 4.0
    return 10.0

xs = sorted(random.uniform(0.2,9.8) for _ in range(24))
pts = [{"x":round(x,3),"y":round(true_fn(x)+random.uniform(-0.8,0.8),3)} for x in xs]

def sse(vals):
    if not vals: return 0.0
    m = sum(vals)/len(vals)
    return sum((v-m)**2 for v in vals)

class Node:
    def __init__(self, pts, depth):
        self.pts = pts
        self.depth = depth
        self.split = None
        self.left = None
        self.right = None
        self.mean = sum(p["y"] for p in pts)/len(pts)

def build(node, max_depth, min_size):
    if node.depth >= max_depth or len(node.pts) < min_size*2:
        return
    ys = [p["y"] for p in node.pts]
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
    if best is None:
        return
    node.split = best[1]
    lp = [p for p in node.pts if p["x"] <= node.split]
    rp = [p for p in node.pts if p["x"] > node.split]
    node.left = Node(lp, node.depth+1)
    node.right = Node(rp, node.depth+1)
    build(node.left, max_depth, min_size)
    build(node.right, max_depth, min_size)

root = Node(pts, 0)
build(root, max_depth=3, min_size=2)

def predict(node, x):
    while node.split is not None:
        node = node.left if x <= node.split else node.right
    return node.mean

# collect leaf regions as (xmin,xmax,mean) by walking the tree
regions = []
def walk(node, lo, hi):
    if node.split is None:
        regions.append({"xmin":round(lo,3),"xmax":round(hi,3),"mean":round(node.mean,3)})
    else:
        walk(node.left, lo, node.split)
        walk(node.right, node.split, hi)
walk(root, 0.0, 10.0)
regions.sort(key=lambda r: r["xmin"])

for p in pts:
    p["pred"] = round(predict(root, p["x"]),3)

rmse = (sum((p["y"]-p["pred"])**2 for p in pts)/len(pts))**0.5

PX = 6.9
pred_px = predict(root, PX)

plan = {
    "points": pts,
    "regions": regions,
    "rmse": round(rmse,3),
    "domain": {"xmin":0,"xmax":10,"ymin":0,"ymax":12},
    "predict": {"x":PX, "y":round(pred_px,3)},
    "ev": {
        "panel_in":0.0,"panel_dur":0.5,
        "tag_in":0.1,"formula_in":0.2,
        "axes_in":0.5,"axes_dur":0.4,
        "dot_start":0.9,"dot_gap":0.08,"dot_dur":0.12,
        "region_start":3.1,"region_gap":0.5,"region_dur":0.5,
        "cards_in":6.3,"card_dur":0.4,
        "predict_in":7.1,"predict_dur":0.6
    },
    "TOTAL": 8.1
}
os.makedirs("public/dt_regression7", exist_ok=True)
with open("public/dt_regression7/plan.json","w") as f:
    json.dump(plan, f, indent=1)
print("regions", regions)
print("rmse", rmse, "pred@",PX,pred_px)
