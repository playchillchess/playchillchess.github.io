# ChillChess human network: one network that plays like a human of ANY rating (rating is an input).
# Streams one month of the Lichess open database (never stored whole), keeps up to PER_BUCKET games for every 25-point
# rating step from 400 to 3000 (both players within 100 of each other), samples positions from them and trains.
import io, os, re, sys, time, json, random, numpy as np, chess, chess.pgn, multiprocessing as mp
sys.path.insert(0, os.path.dirname(__file__)); from att import attacks
URL = os.environ.get("DB_URL", "https://database.lichess.org/standard/lichess_db_standard_rated_2019-01.pgn.zst")
PER_BUCKET = int(os.environ.get("PER_BUCKET", "3000")); POS_PER_GAME = 8; SCAN_SECONDS = int(os.environ.get("SCAN_SECONDS", "5400"))
LO, HI, STEP = 400, 3000, 25; NB = (HI - LO) // STEP
OUT = os.environ.get("OUT_DIR", ".")
def enc(b, ply, me_elo, op_elo):
    v = np.zeros(904, np.uint8); flip = b.turn == chess.BLACK; bd = {}
    for sq, p in b.piece_map().items():
        s = chess.square_mirror(sq) if flip else sq; own = (p.color == b.turn)
        v[(p.piece_type - 1 + (0 if own else 6)) * 64 + s] = 1; bd[s] = (p.piece_type, own)
    us, th = b.turn, not b.turn
    v[768] = b.has_kingside_castling_rights(us); v[769] = b.has_queenside_castling_rights(us); v[770] = b.has_kingside_castling_rights(th); v[771] = b.has_queenside_castling_rights(th)
    v[773] = min(ply, 100) >= 50; v[774:902] = attacks(bd); return v, flip   # 773: late-game bit (ply stored separately)
def work(item):
    txt, we, be = item; out = []
    try:
        g = chess.pgn.read_game(io.StringIO(txt)); mv = list(g.mainline_moves())
    except Exception: return out
    if len(mv) < 10: return out
    plies = random.sample(range(min(len(mv), 120)), min(POS_PER_GAME, min(len(mv), 120)))
    b = chess.Board(); want = set(plies)
    for i, m in enumerate(mv[:120]):
        if i in want:
            me, op = (we, be) if b.turn == chess.WHITE else (be, we)
            v, flip = enc(b, i, me, op); f, t = m.from_square, m.to_square
            if flip: f, t = chess.square_mirror(f), chess.square_mirror(t)
            out.append((np.packbits(v), f * 64 + t, me, op, min(i, 100)))
        b.push(m)
    return out
def scan():
    import requests, zstandard
    counts = [0] * NB; batch = []; t0 = time.time(); seen = 0
    r = requests.get(URL, stream=True, timeout=60); r.raise_for_status()
    text = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(r.raw), encoding="utf-8", errors="ignore")
    hdr = {}; moves = []; inmoves = False
    for line in text:
        if line.startswith("["):
            if inmoves:   # previous game finished
                yield hdr, "".join(moves); hdr = {}; moves = []; inmoves = False
            m = re.match(r'\[(\w+) "([^"]*)"\]', line)
            if m: hdr[m.group(1)] = m.group(2)
        elif line.strip():
            inmoves = True; moves.append(line)
    if inmoves: yield hdr, "".join(moves)
def main():
    counts = [0] * NB; items = []; t0 = time.time(); seen = 0
    for hdr, mv in scan():
        seen += 1
        if seen % 500000 == 0: print(f"scanned {seen} games, kept {sum(counts)}, empty buckets {sum(1 for c in counts if c < PER_BUCKET)}, {int(time.time()-t0)}s", flush=True)
        if time.time() - t0 > SCAN_SECONDS or all(c >= PER_BUCKET for c in counts): break
        try: we, be = int(hdr.get("WhiteElo", 0)), int(hdr.get("BlackElo", 0))
        except ValueError: continue
        if abs(we - be) > 100 or "Correspondence" in hdr.get("Event", "") or hdr.get("Termination") == "Abandoned": continue
        k = ((we + be) // 2 - LO) // STEP
        if k < 0 or k >= NB or counts[k] >= PER_BUCKET: continue
        counts[k] += 1; items.append((mv, we, be))
    print("kept", len(items), "games; per bucket min", min(counts), "max", max(counts), flush=True)
    X = []; Y = []; E = []; P = []
    with mp.Pool(os.cpu_count()) as pool:
        for res in pool.imap_unordered(work, items, chunksize=64):
            for xb, y, me, op, ply in res: X.append(xb); Y.append(y); E.append((me, op)); P.append(ply)
    np.savez(os.path.join(OUT, "human_data.npz"), X=np.array(X), Y=np.array(Y, np.int16), E=np.array(E, np.int16), P=np.array(P, np.uint8), counts=np.array(counts))
    print("positions", len(Y), flush=True)
if __name__ == "__main__": main()
