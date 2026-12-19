// ChillChess engine worker: wraps the Synapse engine (engine.js).
// Messages in:  {id, cmd:'ping'|'move'|'eval'|'review', ...}
// Messages out: {id, type:'done'|'progress'|'error', ...}
if (typeof ChessCore === "undefined") importScripts("engine.js");
if (typeof STYLES === "undefined") importScripts("styles.js");
const core = ChessCore();
const MATE = 30000;
// white-POV centipawns, mates folded to +-10000
function whitePov(score) {
  let s = core.side() ? -score : score;
  if (Math.abs(s) > MATE - 1000) s = s > 0 ? 10000 : -10000;
  return s;
}
function mateIn(score) { // moves to mate from side to move POV, or 0
  if (Math.abs(score) <= MATE - 1000) return 0;
  const plies = MATE - Math.abs(score);
  return (score > 0 ? 1 : -1) * Math.ceil(plies / 2);
}
const PZ_START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const PZ_VAL = [0, 100, 320, 330, 500, 900, 0];
function pzMoveScore(m, ms) { // stm POV score after m, searched for ms
  core.makeMove(m); const st = core.status(); let v;
  if (st === "checkmate") v = MATE - 1; else if (st) v = 0; else v = -core.think({ depth: 0, time: ms, clock: null }, null).score;
  core.unmakeMove(); return v;
}
function pzUnique(best, bestV, ms) { // gap to the second-best move
  let second = -Infinity;
  for (const m of core.legalMoves()) { if (core.moveUci(m) === best) continue; second = Math.max(second, pzMoveScore(m, ms)); }
  return second;
}
function pzBuild(fen, base) {
  core.loadGame(fen, base); const solver = core.side(), line = [];
  if (core.legalMoves().length < 3) return null;
  let mateLine = false, firstQuiet = false, firstCheck = false, firstCap = false, gain = 0;
  for (let k = 0; k < 5; k++) {
    if (core.status()) break;
    const r = core.think({ depth: 0, time: 350, clock: null }, null);
    if (!r.best) break;
    const isMate = r.score > MATE - 1000;
    if (k === 0) { if (r.score < 280) return null; mateLine = isMate; gain = r.score; }
    else if (!isMate && r.score < 200) break;
    if (core.legalMoves().length === 1 && k === 0) return null;
    const second = pzUnique(r.best, r.score, 45);
    const wp = v => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-2000, Math.min(2000, v)))) - 1);
    const unique = isMate ? second < MATE - 1000 : wp(r.score) - wp(second) >= 20;
    if (!unique) { if (k === 0) return null; break; }
    const m = core.parseUci(r.best), f = core.mFrom(m), t = core.mTo(m);
    if (k === 0) { const cap = core.pieceAt(t); firstCap = !!cap; core.makeMove(m); firstCheck = core.inCheck(); core.unmakeMove(); firstQuiet = !firstCap && !firstCheck; }
    line.push(r.best); core.makeMove(m);
    if (core.status()) break;
    if (!mateLine && k >= 1) break;               // material lines: two solver moves are enough
    const rr = core.think({ depth: 0, time: 250, clock: null }, null);
    if (!rr.best) break;
    line.push(rr.best); core.makeMove(core.parseUci(rr.best));
  }
  if (line.length % 2 === 0) line.pop();             // finish on the solver's move
  if (!line.length) return null;
  core.loadGame(fen, base); let need = 9;
  for (let d = 1; d <= 8; d++) { const r = core.think({ depth: d, time: 0, clock: null }, null); if (r.best === line[0]) { need = d; let stable = true; for (let e = d + 1; e <= Math.min(8, d + 2); e++) if (core.think({ depth: e, time: 0, clock: null }, null).best !== line[0]) { stable = false; break; } if (stable) break; need = 9; } }
  const solverMoves = (line.length + 1) / 2;
  let rating = 670 + 165 * need + 150 * (solverMoves - 1) + (firstQuiet ? 230 : 0) - (firstCheck ? 60 : 0) - (firstCap ? 110 : 0) + (mateLine ? 0 : 40) + Math.round((Math.random() - .5) * 120);
  rating = Math.max(400, Math.min(3000, rating));
  const themes = []; if (mateLine) themes.push("Mate in " + solverMoves); else themes.push(gain > 700 ? "Win big material" : "Win material");
  if (firstQuiet) themes.push("Quiet move"); if (solverMoves >= 3 && !mateLine) themes.push("Long line"); if (firstCheck) themes.push("Check first");
  return { fen, setup: base[base.length - 1], pre: base.slice(0, -1), line, rating, themes, color: solver ? "b" : "w" };
}
function genPuzzle(target, deadlineMs) {
  const end = Date.now() + deadlineMs; let best = null, games = 0;
  while (Date.now() < end && games < 40) {
    games++;
    const elo = Math.max(500, Math.min(2300, target - 250 + Math.round((Math.random() - .5) * 600)));
    core.loadGame(PZ_START, []); const moves = []; let prev = 0;
    for (let ply = 0; ply < 110 && Date.now() < end; ply++) {
      if (core.status()) break;
      const now = core.think({ depth: 0, time: 25, clock: null }, null).score;   // stm POV
      if (ply >= 8 && now >= 280 && now + prev >= 200 && true) {
        const fenNow = PZ_START, base = moves.slice();
        const p = pzBuild(fenNow, base);
        if (p && (!best || Math.abs(p.rating - target) < Math.abs(best.rating - target))) best = p;
        if (best && Math.abs(best.rating - target) <= 180) return best;
        core.loadGame(PZ_START, moves);
        if (p) break;                                // one puzzle per game, then a fresh game
      }
      prev = now;
      const last = moves.length ? moves[moves.length - 1] : null, lastTo = last ? (last.charCodeAt(2) - 97) + 16 * (last.charCodeAt(3) - 49) : -1;
      const r = humanPlay(core, { elo, time: 30, style: "synapse", lastTo, moves: moves.slice(), fen: PZ_START, clock: null });
      core.loadGame(PZ_START, moves);
      if (!r || !r.best) break; const m = core.parseUci(r.best); if (!m) break;
      core.makeMove(m); moves.push(r.best);
    }
  }
  return best;
}

self.onmessage = (ev) => {
  const d = ev.data;
  try {
    if (d.cmd === "ping") { postMessage({ id: d.id, type: "done", wasm: core.usingWasm() }); return; }
    if (d.cmd === "move") {
      core.loadGame(d.fen, d.moves);
      const style = d.style && d.style !== "synapse" && STYLES[d.style] ? d.style : null;
      const last = d.moves.length ? d.moves[d.moves.length - 1] : null;
      const lastTo = last ? (last.charCodeAt(2) - 97) + 16 * (last.charCodeAt(3) - 49) : -1;
      let res;
      if (d.elo >= 3300) res = style ? styledThink(core, { style, time: d.time || 0, clock: d.clock || null, contempt: d.contempt || 0 })
        : core.think({ depth: 0, time: d.time || 0, clock: d.clock || null, contempt: d.contempt || 0 }, null);
      else res = humanPlay(core, { elo: d.elo, time: d.time || 800, style: style || "synapse", lastTo, moves: d.moves, fen: d.fen, clock: d.clk });
      postMessage({ id: d.id, type: "done", best: res.best, score: res.score || 0, depth: res.depth || 0 });
      return;
    }
    if (d.cmd === "eval") {
      core.loadGame(d.fen, d.moves);
      const st = core.status();
      if (st) { postMessage({ id: d.id, type: "done", cp: st === "checkmate" ? (core.side() ? 10000 : -10000) : 0, pv: [], status: st }); return; }
      const r = core.think({ depth: 0, time: d.time || 800, clock: null }, null);
      postMessage({ id: d.id, type: "done", cp: whitePov(r.score), mate: mateIn(r.score) * (core.side() ? -1 : 1), best: r.best, pv: r.pv || [], depth: r.depth, stm: core.side() });
      return;
    }
    if (d.cmd === "review") {
      const n = d.moves.length, evals = [], bests = [], sacs = [], mates = [];
      for (let i = 0; i <= n; i++) {
        core.loadGame(d.fen, d.moves.slice(0, i));
        const st = core.status();
        if (st) { evals.push(st === "checkmate" ? (core.side() ? 10000 : -10000) : 0); bests.push(null); mates.push(0); }
        else {
          const tt = d.timeMax ? Math.max(d.timeMin, Math.min(d.timeMax, d.timeMin + (core.legalMoves().length - 15) * 20 + (core.inCheck() ? 150 : 0))) : (d.time || 250);
          const r = core.think({ depth: 0, time: tt, clock: null }, null);
          evals.push(whitePov(r.score)); bests.push(r.best); mates.push(mateIn(r.score) * (core.side() ? -1 : 1));
        }
        if (i < n) { const m = core.parseUci(d.moves[i]); sacs.push(m ? core.sacrifice(m) : 0); }
        postMessage({ id: d.id, type: "progress", done: i + 1, of: n + 1 });
      }
      // second look at every move that wasn't the engine's choice: longer search, and where it ranks
      const played = [], ranks = [], gaps = [];
      if (d.verify) for (let i = 0; i < n; i++) {
        played.push(null); ranks.push(d.moves[i] === bests[i] ? 1 : 0); gaps.push(0);
        if (!bests[i]) continue;
        if (d.moves[i] === bests[i]) {
          // "great": the only good move, everything else is much worse
          core.loadGame(d.fen, d.moves.slice(0, i)); if (core.status() || core.legalMoves().length < 2) continue;
          const s1 = core.side() ? -1 : 1, w1 = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1);
          const r2 = core.think({ depth: 0, time: Math.round((d.verify || 400) * 0.8), clock: null, exclude: [bests[i]] }, null);
          if (r2 && r2.best) gaps[i] = w1(s1 * evals[i]) - w1(s1 * whitePov(r2.score));
          continue;
        }
        core.loadGame(d.fen, d.moves.slice(0, i)); if (core.status()) continue;
        const sg = core.side() ? -1 : 1, swing = Math.abs(evals[i + 1] - evals[i]);
        const wp = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1);
        const firstLoss = wp(sg * evals[i]) - wp(sg * evals[i + 1]);
        if (firstLoss > 25) { ranks[i] = 4; continue; }   // clearly bad either way
        const complex = swing > 60 || core.inCheck() || core.legalMoves().length > 32 || Math.abs(evals[i]) < 250;
        const t = Math.round((d.verify || 400) * (complex ? 2.2 : 1.3));
        const rb = core.think({ depth: 0, time: t, clock: null, only: [bests[i]] }, null);
        core.loadGame(d.fen, d.moves.slice(0, i));
        const ru = core.think({ depth: 0, time: t, clock: null, only: [d.moves[i]] }, null);
        if (rb && rb.best) evals[i] = whitePov(rb.score);
        if (ru && ru.best) played[i] = whitePov(ru.score);
        // rank: is it the 2nd or 3rd choice?
        const loss2 = wp(sg * evals[i]) - wp(sg * (played[i] != null ? played[i] : evals[i + 1]));
        if (loss2 > 4) { ranks[i] = 4; postMessage({ id: d.id, type: "progress", done: n + 1, of: n + 1, verify: i + 1, vof: n }); continue; }
        const ex = [bests[i]];
        for (let k = 2; k <= 3; k++) {
          core.loadGame(d.fen, d.moves.slice(0, i));
          const r = core.think({ depth: 0, time: Math.round(t * 0.6), clock: null, exclude: ex }, null);
          if (!r || !r.best) break; if (r.best === d.moves[i]) { ranks[i] = k; break; } ex.push(r.best);
        }
        if (!ranks[i]) ranks[i] = 4;
        postMessage({ id: d.id, type: "progress", done: n + 1, of: n + 1, verify: i + 1, vof: n });
      }
      postMessage({ id: d.id, type: "done", evals, bests, sacs, mates, played, ranks, gaps });
      return;
    }
    if (d.cmd === "puzzle") {
      const p = genPuzzle(Math.max(400, Math.min(2900, +d.target || 1500)), Math.max(3000, Math.min(30000, +d.time || 15000)));
      postMessage({ id: d.id, type: "done", puzzle: p ? { m: p.pre.concat([p.setup]).join(" "), l: p.line.join(" "), r: p.rating, t: p.themes } : null });
      return;
    }
    postMessage({ id: d.id, type: "error", msg: "unknown command" });
  } catch (e) {
    postMessage({ id: d.id, type: "error", msg: String(e && e.message || e) });
  }
};
