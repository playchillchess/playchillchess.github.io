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
          // full reviews: 0.75-1.25 s per position, more for busier positions (more legal moves, checks)
          const tt = d.timeMax ? Math.max(d.timeMin, Math.min(d.timeMax, d.timeMin + (core.legalMoves().length - 15) * 20 + (core.inCheck() ? 150 : 0))) : (d.time || 250);
          const r = core.think({ depth: 0, time: tt, clock: null }, null);
          evals.push(whitePov(r.score)); bests.push(r.best); mates.push(mateIn(r.score) * (core.side() ? -1 : 1));
        }
        if (i < n) { const m = core.parseUci(d.moves[i]); sacs.push(m ? core.sacrifice(m) : 0); }
        postMessage({ id: d.id, type: "progress", done: i + 1, of: n + 1 });
      }
      postMessage({ id: d.id, type: "done", evals, bests, sacs, mates });
      return;
    }
    postMessage({ id: d.id, type: "error", msg: "unknown command" });
  } catch (e) {
    postMessage({ id: d.id, type: "error", msg: String(e && e.message || e) });
  }
};
