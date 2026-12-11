import os, json, time, numpy as np, torch, torch.nn as nn
torch.set_num_threads(os.cpu_count()); torch.manual_seed(0); np.random.seed(0)
OUT = os.environ.get("OUT_DIR", "."); EPOCHS = int(os.environ.get("EPOCHS", "8")); H1, H2 = int(os.environ.get("H1", "1024")), 512
d = np.load(os.path.join(OUT, "human_data.npz")); Xp, Y, E, P = d["X"], d["Y"].astype(np.int64), d["E"].astype(np.float32), d["P"].astype(np.float32)
n = len(Y); idx = np.random.permutation(n); te, tr = idx[:20000], idx[20000:]
def batch(ix):
    x = np.unpackbits(Xp[ix], axis=1)[:, :904].astype(np.float32)
    x[:, 772] = 0; x[:, 773] = P[ix] / 100.0                # 772: "is Jim" flag (0 here); 773: game progress
    x[:, 902] = (E[ix, 0] - 1500) / 500; x[:, 903] = (E[ix, 1] - 1500) / 500   # the mover's and opponent's ratings
    return torch.from_numpy(x)
net = nn.Sequential(nn.Linear(904, H1), nn.ReLU(), nn.Dropout(0.1), nn.Linear(H1, H2), nn.ReLU(), nn.Dropout(0.1), nn.Linear(H2, 4096))
def ev():
    net.eval(); c = 0; c3 = 0
    with torch.no_grad():
        for k in range(0, len(te), 4096):
            ix = te[k:k+4096]; p = net(batch(ix)); y = torch.from_numpy(Y[ix]); c += (p.argmax(1) == y).sum().item(); c3 += (p.topk(3, 1).indices == y[:, None]).any(1).sum().item()
    net.train(); return round(c / len(te), 4), round(c3 / len(te), 4)
opt = torch.optim.Adam(net.parameters(), lr=1e-3)
for ep in range(EPOCHS):
    for g in opt.param_groups: g["lr"] = 1e-3 * (0.7 ** ep)
    perm = np.random.permutation(tr); t0 = time.time()
    for k in range(0, len(perm), 1024):
        ix = np.sort(perm[k:k+1024]); loss = nn.functional.cross_entropy(net(batch(ix)), torch.from_numpy(Y[ix])); opt.zero_grad(); loss.backward(); opt.step()
    print("epoch", ep, ev(), int(time.time() - t0), "s", flush=True)
sd = net.state_dict(); out = bytearray()
for i in (0, 3, 6):
    W = sd[f"{i}.weight"].numpy().T.astype(np.float32); b = sd[f"{i}.bias"].numpy().astype(np.float32)
    sc = np.abs(W).max(0) / 127 + 1e-12; q = np.clip(np.round(W / sc), -127, 127).astype(np.int8); out += sc.astype(np.float32).tobytes() + q.tobytes() + b.tobytes()
h = len(out) // 2; open(os.path.join(OUT, "human_model_1.bin"), "wb").write(out[:h]); open(os.path.join(OUT, "human_model_2.bin"), "wb").write(out[h:])
a1, a3 = ev(); json.dump({"ver": "h1-" + str(int(time.time())), "H1": H1, "H2": H2, "inputs": 904, "parts": ["human_model_1.bin", "human_model_2.bin"], "positions": int(n), "games_per_bucket": d["counts"].tolist(), "top1": a1, "top3": a3}, open(os.path.join(OUT, "human_meta.json"), "w"))
print("done", a1, a3)
