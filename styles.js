// Human opening book: [move, weight around 400 rating, weight around 2500 rating].
// Shapes follow Lichess explorer trends by rating (e.g. 1.e4 ~66% at 400 vs ~45% at 2500;
// 3.Bc4 preferred over 3.Bb5 below ~2200; 2.Qh5 ~10% among beginners, ~0 for masters).
const HUMAN_BOOK = {
  "": [["e2e4", 66, 45], ["d2d4", 20, 34], ["g1f3", 3, 10], ["c2c4", 2, 8], ["e2e3", 3, 0.5], ["b1c3", 2, 0.5], ["g2g3", 1, 1.5], ["d2d3", 2, 0.2], ["f2f4", 1, 0.5]],
  "e2e4": [["e7e5", 55, 30], ["c7c5", 12, 32], ["e7e6", 6, 10], ["c7c6", 4, 9], ["d7d5", 8, 4], ["d7d6", 5, 3], ["b8c6", 5, 1], ["g7g6", 3, 2], ["g8f6", 2, 2]],
  "e2e4 e7e5": [["g1f3", 55, 85], ["d1h5", 10, 0], ["f1c4", 12, 4], ["b1c3", 6, 4], ["d2d4", 6, 5], ["f2f4", 3, 2], ["d1f3", 5, 0]],
  "e2e4 e7e5 g1f3": [["b8c6", 60, 80], ["d7d6", 15, 6], ["g8f6", 5, 12], ["f7f6", 4, 0], ["d7d5", 4, 0], ["f8c5", 4, 1]],
  "e2e4 e7e5 g1f3 b8c6": [["f1c4", 36, 29], ["f1b5", 14, 46], ["d2d4", 12, 15], ["b1c3", 12, 6], ["d2d3", 6, 1], ["c2c3", 2, 2]],
  "e2e4 e7e5 g1f3 b8c6 f1c4": [["f8c5", 40, 45], ["g8f6", 25, 45], ["d7d6", 12, 3], ["h7h6", 8, 2], ["f8e7", 6, 3]],
  "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6": [["f3g5", 25, 8], ["d2d3", 30, 55], ["b1c3", 15, 5], ["e1g1", 15, 15], ["d2d4", 5, 15]],
  "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5": [["c2c3", 25, 40], ["d2d3", 25, 30], ["e1g1", 20, 20], ["b1c3", 20, 5], ["b2b4", 3, 5]],
  "e2e4 e7e5 g1f3 b8c6 f1b5": [["a7a6", 40, 70], ["g8f6", 25, 25], ["d7d6", 10, 2], ["f8c5", 8, 3]],
  "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6": [["b5a4", 50, 90], ["b5c6", 50, 10]],
  "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4": [["g8f6", 70, 90], ["d7d6", 15, 5], ["b7b5", 15, 5]],
  "e2e4 e7e5 g1f3 b8c6 f1b5 g8f6": [["e1g1", 40, 80], ["d2d3", 40, 20], ["b1c3", 20, 3]],
  "e2e4 e7e5 g1f3 b8c6 d2d4": [["e5d4", 85, 95], ["d7d6", 10, 3]],
  "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4": [["f3d4", 60, 90], ["f1c4", 20, 5], ["c2c3", 10, 5]],
  "e2e4 e7e5 d1h5": [["b8c6", 35, 60], ["g7g6", 25, 30], ["d7d6", 15, 10], ["g8f6", 15, 0], ["d8e7", 10, 5]],
  "e2e4 e7e5 d1h5 b8c6": [["f1c4", 85, 90], ["g1f3", 15, 10]],
  "e2e4 e7e5 d1h5 b8c6 f1c4": [["g7g6", 45, 60], ["g8f6", 25, 0], ["d8e7", 20, 30], ["d8f6", 10, 10]],
  "e2e4 e7e5 f1c4": [["g8f6", 40, 70], ["b8c6", 35, 20], ["f8c5", 20, 10]],
  "e2e4 c7c5": [["g1f3", 31, 72], ["b1c3", 25, 15], ["d2d4", 12, 3], ["f1c4", 10, 0], ["c2c3", 5, 8]],
  "e2e4 c7c5 g1f3": [["b8c6", 42, 26], ["d7d6", 26, 43], ["e7e6", 10, 23], ["g7g6", 6, 5]],
  "e2e4 c7c5 g1f3 d7d6": [["d2d4", 70, 92], ["f1b5", 10, 6], ["b1c3", 15, 2]],
  "e2e4 c7c5 g1f3 b8c6": [["d2d4", 60, 75], ["f1b5", 10, 20], ["b1c3", 15, 3], ["f1c4", 15, 0]],
  "e2e4 c7c5 g1f3 d7d6 d2d4": [["c5d4", 95, 98]],
  "e2e4 c7c5 g1f3 b8c6 d2d4": [["c5d4", 95, 98]],
  "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4": [["f3d4", 90, 98], ["d1d4", 10, 2]],
  "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4": [["f3d4", 90, 98], ["d1d4", 10, 2]],
  "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4": [["g8f6", 70, 95], ["b8c6", 20, 3], ["e7e5", 10, 2]],
  "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6": [["b1c3", 85, 95], ["f1d3", 15, 5]],
  "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3": [["a7a6", 20, 45], ["b8c6", 30, 20], ["g7g6", 25, 20], ["e7e6", 15, 10], ["e7e5", 10, 5]],
  "e2e4 e7e6": [["d2d4", 65, 90], ["g1f3", 15, 4], ["b1c3", 8, 3], ["d2d3", 5, 3]],
  "e2e4 e7e6 d2d4": [["d7d5", 85, 98], ["c7c5", 10, 1]],
  "e2e4 e7e6 d2d4 d7d5": [["b1c3", 30, 45], ["e4e5", 30, 30], ["e4d5", 25, 8], ["b1d2", 5, 17]],
  "e2e4 c7c6": [["d2d4", 60, 85], ["g1f3", 15, 5], ["b1c3", 15, 10]],
  "e2e4 c7c6 d2d4": [["d7d5", 90, 98]],
  "e2e4 c7c6 d2d4 d7d5": [["e4e5", 25, 40], ["b1c3", 30, 40], ["e4d5", 35, 15], ["b1d2", 10, 5]],
  "e2e4 d7d5": [["e4d5", 90, 95], ["e4e5", 7, 3]],
  "e2e4 d7d5 e4d5": [["d8d5", 70, 60], ["g8f6", 25, 40]],
  "e2e4 d7d5 e4d5 d8d5": [["b1c3", 70, 85], ["g1f3", 20, 10], ["d2d4", 10, 5]],
  "d2d4": [["d7d5", 45, 40], ["g8f6", 25, 55], ["e7e6", 6, 3], ["b8c6", 5, 1], ["c7c5", 3, 1], ["f7f5", 3, 2], ["g7g6", 3, 2], ["d7d6", 3, 1]],
  "d2d4 d7d5": [["c2c4", 15, 60], ["c1f4", 25, 10], ["g1f3", 20, 20], ["e2e3", 20, 2], ["b1c3", 12, 3], ["c1g5", 5, 3]],
  "d2d4 d7d5 c1f4": [["g8f6", 17, 43], ["b8c6", 38, 2], ["c7c5", 2, 27], ["e7e6", 15, 15], ["c8f5", 15, 10]],
  "d2d4 d7d5 c2c4": [["e7e6", 25, 40], ["c7c6", 20, 35], ["d5c4", 35, 20], ["b8c6", 10, 2], ["c8f5", 10, 2]],
  "d2d4 d7d5 c2c4 e7e6": [["b1c3", 60, 70], ["g1f3", 30, 30]],
  "d2d4 d7d5 c2c4 c7c6": [["g1f3", 40, 60], ["b1c3", 40, 35], ["c4d5", 20, 5]],
  "d2d4 d7d5 c2c4 d5c4": [["e2e3", 30, 40], ["e2e4", 40, 35], ["g1f3", 30, 25]],
  "d2d4 d7d5 g1f3": [["g8f6", 60, 70], ["c8f5", 15, 5], ["e7e6", 15, 10], ["c7c6", 10, 15]],
  "d2d4 g8f6": [["c2c4", 25, 80], ["g1f3", 30, 15], ["c1f4", 25, 5], ["b1c3", 10, 0]],
  "d2d4 g8f6 c2c4": [["e7e6", 30, 40], ["g7g6", 30, 35], ["c7c5", 10, 10], ["e7e5", 10, 2]],
  "d2d4 g8f6 c2c4 e7e6": [["b1c3", 40, 50], ["g1f3", 40, 45], ["g2g3", 20, 5]],
  "d2d4 g8f6 c2c4 g7g6": [["b1c3", 70, 80], ["g1f3", 20, 15], ["g2g3", 10, 5]],
  "g1f3": [["d7d5", 40, 40], ["g8f6", 30, 45], ["c7c5", 10, 10], ["e7e5", 10, 0]],
  "c2c4": [["e7e5", 40, 30], ["g8f6", 25, 35], ["c7c5", 15, 20], ["e7e6", 10, 10]],
  "e2e3": [["e7e5", 40, 40], ["d7d5", 40, 40], ["g8f6", 20, 20]],
  "b1c3": [["d7d5", 45, 50], ["e7e5", 45, 40], ["g8f6", 10, 10]]
};

// ChillChess playstyles on top of the Synapse engine (engine.js).
// Each style scores every legal move for features it likes or dislikes (in centipawns).
//  - Full strength (3300): the scores go into Synapse's root-move bias, capped at +-30 cp,
//    so the style only breaks near-ties and the search still decides.
//  - Below 3300: the same human-like model as Synapse 5.5 (shallow lookahead, natural-move
//    preference, rating-fitted slip rate), with the style score added to each move's appeal.
const STYLES = {
  synapse:   {},
  blaze:     { check: 25, approach: 6, storm: 14, sacLove: 0.15, trade: -12, queenTrade: -30, contempt: 30 },
  fortress:  { castle: 40, guard: 5, shieldPush: -25, trade: 10, retreat: 4, check: -4, storm: -6, contempt: -10 },
  hoarder:   { grab: 0.12, sacLove: -0.2, trade: 6, contempt: 10 },
  gambit:    { gambit: 40, check: 15, capture: 6, forcing: 0.8, sacLove: 0.08, contempt: 20 },
  architect: { center: 12, develop: 15, rim: -15, earlyQueen: -25, shieldPush: -15, flankPawn: -8, check: -3, contempt: 5 },
  grinder:   { trade: 16, queenTrade: 22, capture: 3, contempt: 0 }
};
const STYLE_VAL = [0, 100, 320, 330, 500, 900, 0];
const STYLE_HUMAN = 2.2;   // below full strength the style counts more, like a human's habits

function styleCtx(core) {
  const side = core.side(); let ek = -1, ok = -1;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = r * 16 + f, p = core.pieceAt(s); if ((p & 7) === 6) { if ((p >> 3) === side) ok = s; else ek = s; } }
  const full = +(core.getFen().split(" ")[5]) || 1;
  return { side, ek, ok, full };
}
const kdist = (a, b) => Math.max(Math.abs((a >> 4) - (b >> 4)), Math.abs((a & 7) - (b & 7)));

// static part of the style score (needs the position before the move)
function styleStatic(core, m, c, W) {
  const f = core.mFrom(m), t = core.mTo(m), p = core.pieceAt(f), pt = p & 7, victim = core.pieceAt(t);
  const ep = pt === 1 && (f & 7) !== (t & 7) && !victim, capV = victim ? STYLE_VAL[victim & 7] : ep ? 100 : 0;
  const fwd = c.side ? (f >> 4) - (t >> 4) : (t >> 4) - (f >> 4), home = c.side ? 7 : 0;
  let s = 0;
  if (W.approach && pt > 1 && pt < 6 && c.ek >= 0) s += W.approach * (kdist(f, c.ek) - kdist(t, c.ek));
  if (W.guard && pt > 1 && pt < 6 && c.ok >= 0) s += W.guard * (kdist(f, c.ok) - kdist(t, c.ok));
  if (W.storm && pt === 1 && fwd > 0 && c.ek >= 0 && Math.abs((f & 7) - (c.ek & 7)) <= 1 && ((c.ek & 7) <= 2 || (c.ek & 7) >= 5)) s += W.storm;
  if (W.shieldPush && pt === 1 && c.ok >= 0 && (c.ok >> 4) === home && ((c.ok & 7) <= 2 || (c.ok & 7) >= 5) && Math.abs((f & 7) - (c.ok & 7)) <= 1) s += W.shieldPush;
  if (W.sacLove || W.gambit) { const sac = core.sacrifice(m); if (W.sacLove) s += W.sacLove * Math.min(300, sac); if (W.gambit && c.full <= 10 && pt === 1 && sac >= 80 && sac <= 150) s += W.gambit; }
  if (capV >= 300 && Math.abs(capV - STYLE_VAL[pt]) <= 50) s += (W.trade || 0) + (capV === 900 ? (W.queenTrade || 0) : 0);
  if (W.castle && pt === 6 && Math.abs((t & 7) - (f & 7)) === 2) s += W.castle;
  if (W.retreat && pt > 1 && pt < 6 && fwd < 0) s += W.retreat;
  if (W.grab && capV) s += W.grab * capV;
  if (W.capture && capV) s += W.capture;
  if (W.center && (pt === 1 || pt === 2) && (t === 51 || t === 52 || t === 67 || t === 68)) s += W.center;
  if (W.center && (pt === 2 || pt === 3) && (t & 7) >= 2 && (t & 7) <= 5 && (t >> 4) >= 2 && (t >> 4) <= 5) s += W.center / 2;
  if (W.develop && c.full <= 12 && (pt === 2 || pt === 3) && (f >> 4) === home) s += W.develop;
  if (W.rim && pt === 2 && ((t & 7) === 0 || (t & 7) === 7)) s += W.rim;
  if (W.earlyQueen && pt === 5 && c.full <= 8 && !capV) s += W.earlyQueen;
  if (W.flankPawn && pt === 1 && c.full <= 15 && ((f & 7) <= 1 || (f & 7) >= 6)) s += W.flankPawn;
  return s;
}
// part that needs the move made (call between makeMove and unmakeMove)
function styleAfter(core, W) {
  let s = 0;
  if (W.check && core.inCheck()) s += W.check;
  if (W.forcing) s += W.forcing * Math.max(0, 25 - core.legalMoves().length);
  return s;
}
function styleScores(core, style) {
  const W = STYLES[style] || {}, c = styleCtx(core), out = {};
  for (const m of core.legalMoves()) { let s = styleStatic(core, m, c, W); core.makeMove(m); s += styleAfter(core, W); core.unmakeMove(); out[core.moveUci(m)] = s; }
  return out;
}
// full strength with a style: Synapse search + capped root bias
function styledThink(core, params) {
  const W = STYLES[params.style] || {};
  const raw = styleScores(core, params.style), bias = {};
  for (const u in raw) bias[u] = Math.round(Math.max(-30, Math.min(30, raw[u] * 0.6)));
  return core.think({ depth: 0, time: params.time || 0, clock: params.clock || null, contempt: (W.contempt || 0) + (params.contempt || 0), bias }, null);
}
// Synapse 5.5's human-like move choice at a set Elo, plus the style's preferences
function styledHumanMove(core, params) {
  // the Elo levels were calibrated with Synapse 5.5's search, so the human mode keeps using it (thinkJS in Synapse 6)
  const hThink = core.thinkJS || core.think;
  // shallow human search can't see sacrifice payoffs, so material-giving terms are left out here
  const W = Object.assign({}, STYLES[params.style] || {}); delete W.sacLove; if (W.gambit) W.gambit = 15;
  const elo = Math.max(20, Math.min(3400, params.elo | 0));
  const lm = core.legalMoves(); if (!lm.length) return { best: null };
  if (lm.length === 1) return { best: core.moveUci(lm[0]), score: 0, depth: 0 };
  const depth = elo < 600 ? 1 : elo < 1000 ? 2 : elo < 1400 ? 2 : elo < 1700 ? 3 : elo < 2000 ? 4 : elo < 2300 ? 5 : elo < 2600 ? 7 : 9;
  const TP = [[1500, 30], [2000, 26], [2500, 18], [2800, 12], [3300, 3]]; let tp = 0;
  for (let i = 0; i + 1 < TP.length; i++) if (elo >= TP[i][0] && elo <= TP[i + 1][0]) tp = TP[i][1] + (elo - TP[i][0]) / (TP[i + 1][0] - TP[i][0]) * (TP[i + 1][1] - TP[i][1]);
  // Human pressure: blunder rates rise sharply in the last seconds (Chess.com blitz data: ~21% -> ~32% at 800,
  // ~12% -> ~23% at 2000) and players blunder more once they are already better.
  const clock = params.clock == null ? Infinity : params.clock;
  const pressure = clock < 10000 ? 1.55 : clock < 30000 ? 1.2 : 1;
  let temp = Math.max(4, tp, 230 * Math.exp(-(elo - 100) / 650)) * pressure;
  const HB = [[100, 40], [500, 25], [1000, 11], [1500, 6.5], [2000, 5.5], [2500, 3], [2800, 1.6], [3300, 0]];
  let hb = 0; for (let i = 0; i + 1 < HB.length; i++) if (elo >= HB[i][0] && elo <= HB[i + 1][0]) { const t = (elo - HB[i][0]) / (HB[i + 1][0] - HB[i][0]); hb = HB[i][1] + t * (HB[i + 1][1] - HB[i][1]); }
  const realize = elo < 1900 ? 0.85 : elo < 2200 ? 0.85 - (elo - 1900) / 300 * 0.35 : 0.5;
  const blunderP = Math.min(0.6, Math.max(0.35 * Math.exp(-(elo - 100) / 420), elo >= 1100 ? hb / 100 / realize : 0) * pressure);
  const blunder = Math.random() < blunderP, d = blunder ? 1 : depth;
  const per = Math.max(5, Math.floor((params.time || 800) / lm.length));
  const c = styleCtx(core), lastTo = params.lastTo == null ? -1 : params.lastTo, contempt = -(W.contempt || 0);
  const quick = () => { try { return core.nnEval(); } catch (e) { return core.evaluate(); } };
  const sc = [];
  for (const m of lm) {
    const f = core.mFrom(m), t = core.mTo(m), pt = core.pieceAt(f) & 7, cap = !!core.pieceAt(t) || (pt === 1 && (f & 7) !== (t & 7)), recap = cap && t === lastTo;
    const castle = pt === 6 && Math.abs((t & 7) - (f & 7)) === 2;
    let sty = styleStatic(core, m, c, W);
    core.makeMove(m);
    let v; const st = core.status();
    if (st === "checkmate") v = 29000; else if (st) v = 0;
    else if (blunder) v = -quick();
    else { const r = hThink({ depth: d, time: per, clock: null, contempt }, null); v = -r.score; }
    const chk = core.inCheck(); sty += styleAfter(core, W);
    core.unmakeMove();
    let nat = elo < 2200 ? (recap ? 40 : 0) + (cap ? 15 : 0) + (chk ? 12 : 0) : 0;
    if (c.full <= 12) {
      const fr = f >> 4, fc = f & 7, tc = t & 7, home = c.side ? 7 : 0;
      if ((pt === 2 || pt === 3) && fr === home) nat += 30;
      if (castle) nat += 45;
      if (pt === 1 && (fc === 3 || fc === 4) && fr === (c.side ? 6 : 1)) nat += 25;
      if (pt === 1 && (fc === 0 || fc === 7 || ((fc === 1 || fc === 6) && c.full <= 6))) nat -= 25;
      if (pt === 5 && c.full <= 8 && !cap) nat -= 25;
      if (pt === 6 && !castle) nat -= 40;
      if (pt === 2 && (tc === 0 || tc === 7)) nat -= 20;
    }
    sc.push({ m, v, w: v + nat * Math.max(0.35, (2400 - Math.min(2400, elo)) / 1100) + sty * STYLE_HUMAN });
  }
  const top = Math.max(...sc.map(x => x.w));
  if (top > 250 && top < 20000) temp *= 1.25;   // already winning: a little careless
  const mate1 = sc.find(x => x.v >= 29000);
  if (mate1 && Math.random() < Math.min(0.98, 0.6 + elo / 3000)) return { best: core.moveUci(mate1.m), score: mate1.v, depth: d };
  let tot = 0; for (const x of sc) { x.p = Math.exp(Math.max(-50, (x.w - top) / temp)); tot += x.p; }
  const draw = () => { let r = Math.random() * tot; for (const x of sc) { r -= x.p; if (r <= 0) return x; } return sc[0]; };
  let pick = draw();
  // Piece-hang guard: big material blunders get rarer fast with rating (ChessBase: blunders roughly halve
  // per +600 Elo). A move that drops a piece is kept only with a rating-dependent probability.
  if (elo < 3300) {
    const keepPiece = Math.min(1, 1.6 * Math.exp(-(elo - 400) / 500)), keepQueen = keepPiece * keepPiece;
    let ref = null;
    const lossOf = x => {
      if (ref === null) { const r = hThink({ depth: 3, time: 40, clock: null }, null); ref = r.score; }
      core.makeMove(x.m); const st = core.status(); let v;
      if (st === "checkmate") v = 29000; else if (st) v = 0; else v = -hThink({ depth: 2, time: 25, clock: null }, null).score;
      core.unmakeMove(); return ref - v;
    };
    for (let tries = 0; tries < 4; tries++) {
      const loss = lossOf(pick);
      if (loss < 450) break;
      const keep = loss >= 800 ? keepQueen : keepPiece;
      if (Math.random() < keep) break;
      pick.p = 0; tot = sc.reduce((a, x) => a + x.p, 0);
      if (tot <= 0) { pick = sc.slice().sort((a, b) => b.v - a.v)[0]; break; }
      pick = draw();
    }
  }
  return { best: core.moveUci(pick.m), score: pick.v, depth: d, blunder };
}
// Opening book first (human move frequencies for this rating), then the human model.
function humanPlay(core, params) {
  const elo = params.elo | 0, moves = params.moves || null;
  const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  if (moves && params.fen === START_FEN && typeof HUMAN_BOOK !== "undefined" && elo < 3300) {
    const maxPly = 3 + Math.floor(Math.max(0, elo - 200) / 220);
    const line = HUMAN_BOOK[moves.join(" ")];
    if (line && moves.length < maxPly && Math.random() < (elo >= 1200 ? 0.97 : 0.9)) {
      const t = Math.max(0, Math.min(1, (elo - 400) / 2100));
      const opts = line.map(([u, a, b]) => [u, (1 - t) * a + t * b]).filter(([u, w]) => w > 0 && core.parseUci(u));
      let tot = opts.reduce((s, o) => s + o[1], 0), r = Math.random() * tot;
      for (const [u, w] of opts) { r -= w; if (r <= 0) return { best: u, score: 0, depth: 0, book: true }; }
    }
  }
  return styledHumanMove(core, params);
}
if (typeof module !== "undefined") { module.exports = { STYLES, styledThink, styledHumanMove, styleScores, humanPlay }; }
