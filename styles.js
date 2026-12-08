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
  // shallow human search can't see sacrifice payoffs, so material-giving terms are left out here
  const W = Object.assign({}, STYLES[params.style] || {}); delete W.sacLove; if (W.gambit) W.gambit = 15;
  const elo = Math.max(20, Math.min(3400, params.elo | 0));
  const lm = core.legalMoves(); if (!lm.length) return { best: null };
  if (lm.length === 1) return { best: core.moveUci(lm[0]), score: 0, depth: 0 };
  const depth = elo < 600 ? 1 : elo < 1000 ? 2 : elo < 1400 ? 2 : elo < 1700 ? 3 : elo < 2000 ? 4 : elo < 2300 ? 5 : elo < 2600 ? 7 : 9;
  const TP = [[1500, 30], [2000, 26], [2500, 18], [2800, 12], [3300, 3]]; let tp = 0;
  for (let i = 0; i + 1 < TP.length; i++) if (elo >= TP[i][0] && elo <= TP[i + 1][0]) tp = TP[i][1] + (elo - TP[i][0]) / (TP[i + 1][0] - TP[i][0]) * (TP[i + 1][1] - TP[i][1]);
  const temp = Math.max(4, tp, 230 * Math.exp(-(elo - 100) / 650));
  const HB = [[100, 40], [500, 25], [1000, 11], [1500, 6.5], [2000, 5.5], [2500, 3], [2800, 1.6], [3300, 0]];
  let hb = 0; for (let i = 0; i + 1 < HB.length; i++) if (elo >= HB[i][0] && elo <= HB[i + 1][0]) { const t = (elo - HB[i][0]) / (HB[i + 1][0] - HB[i][0]); hb = HB[i][1] + t * (HB[i + 1][1] - HB[i][1]); }
  const realize = elo < 1900 ? 0.85 : elo < 2200 ? 0.85 - (elo - 1900) / 300 * 0.35 : 0.5;
  const blunderP = Math.max(0.35 * Math.exp(-(elo - 100) / 420), elo >= 1100 ? hb / 100 / realize : 0);
  const blunder = Math.random() < blunderP, d = blunder ? 1 : depth;
  const per = Math.max(5, Math.floor((params.time || 800) / lm.length));
  const c = styleCtx(core), lastTo = params.lastTo == null ? -1 : params.lastTo, contempt = -(W.contempt || 0);
  const quick = () => { try { return core.nnEval(); } catch (e) { return core.evaluate(); } };
  const sc = [];
  for (const m of lm) {
    const f = core.mFrom(m), t = core.mTo(m), pt = core.pieceAt(f) & 7, cap = !!core.pieceAt(t) || (pt === 1 && (f & 7) !== (t & 7)), recap = cap && t === lastTo;
    const castle = pt === 6 && Math.abs((t & 7) - (f & 7)) === 2;
    let sty = styleStatic(core, m, c, W);   // scaled by STYLE_HUMAN below
    core.makeMove(m);
    let v; const st = core.status();
    if (st === "checkmate") v = 29000; else if (st) v = 0;
    else if (blunder) v = -quick();
    else { const r = core.think({ depth: d, time: per, clock: null, contempt }, null); v = -r.score; }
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
  const mate1 = sc.find(x => x.v >= 29000);
  if (mate1 && Math.random() < Math.min(0.98, 0.6 + elo / 3000)) return { best: core.moveUci(mate1.m), score: mate1.v, depth: d };
  let tot = 0; for (const x of sc) { x.p = Math.exp(Math.max(-50, (x.w - top) / temp)); tot += x.p; }
  let r = Math.random() * tot, pick = sc[0];
  for (const x of sc) { r -= x.p; if (r <= 0) { pick = x; break; } }
  return { best: core.moveUci(pick.m), score: pick.v, depth: d, blunder };
}
if (typeof module !== "undefined") module.exports = { STYLES, styledThink, styledHumanMove, styleScores };
