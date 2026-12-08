/* Pure game logic. No DOM access, so it runs in the browser and in Node tests. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.XOGame = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  var LEVELS = ["easy", "medium", "hard"];

  function emptyBoard() {
    return [null, null, null, null, null, null, null, null, null];
  }

  /** Returns { winner: "X"|"O", line: [a,b,c] } or null. */
  function getWinner(board) {
    for (var i = 0; i < LINES.length; i++) {
      var l = LINES[i];
      var v = board[l[0]];
      if (v && v === board[l[1]] && v === board[l[2]]) return { winner: v, line: l.slice() };
    }
    return null;
  }

  function isFull(board) {
    for (var i = 0; i < 9; i++) if (board[i] === null) return false;
    return true;
  }

  function availableMoves(board) {
    var out = [];
    for (var i = 0; i < 9; i++) if (board[i] === null) out.push(i);
    return out;
  }

  function other(p) { return p === "X" ? "O" : "X"; }

  function isPlayer(p) { return p === "X" || p === "O"; }

  /** True when `index` is a free cell on a board that still has no winner. */
  function isLegalMove(board, index) {
    if (typeof index !== "number" || !isFinite(index) || Math.floor(index) !== index) return false;
    if (index < 0 || index > 8) return false;
    if (board[index] !== null) return false;
    return getWinner(board) === null;
  }

  /** Returns a new board with the move applied, or null if the move is illegal. */
  function applyMove(board, index, player) {
    if (!isPlayer(player) || !isLegalMove(board, index)) return null;
    var next = board.slice();
    next[index] = player;
    return next;
  }

  /** Minimax with alpha-beta. Score is from the point of view of `me`. */
  function minimax(board, turn, me, depth, alpha, beta) {
    var w = getWinner(board);
    if (w) return w.winner === me ? 10 - depth : depth - 10;
    if (isFull(board)) return 0;
    var moves = availableMoves(board);
    var best;
    if (turn === me) {
      best = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        board[moves[i]] = turn;
        best = Math.max(best, minimax(board, other(turn), me, depth + 1, alpha, beta));
        board[moves[i]] = null;
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
    } else {
      best = Infinity;
      for (var j = 0; j < moves.length; j++) {
        board[moves[j]] = turn;
        best = Math.min(best, minimax(board, other(turn), me, depth + 1, alpha, beta));
        board[moves[j]] = null;
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  }

  /**
   * Picks a move for `player`.
   * level: "easy" (random), "medium" (blocks and wins, else random), "hard" (perfect play).
   * An unknown level is treated as "medium" so a bad setting never crashes the game.
   * rng is injectable for tests; its result is clamped so a value of exactly 1 cannot
   * index past the end of the move list.
   */
  function bestMove(board, player, level, rng) {
    rng = rng || Math.random;
    var moves = availableMoves(board);
    if (!moves.length) return -1;
    var pick = function (arr) {
      var r = Number(rng());
      if (!(r >= 0)) r = 0;
      if (r >= 1) r = 0.999999999;
      return arr[Math.floor(r * arr.length)];
    };
    if (level !== "easy" && level !== "hard") level = "medium";
    if (level === "easy") return pick(moves);
    if (level === "medium") {
      var copy = board.slice();
      for (var i = 0; i < moves.length; i++) {
        copy[moves[i]] = player;
        if (getWinner(copy)) return moves[i];
        copy[moves[i]] = null;
      }
      for (var k = 0; k < moves.length; k++) {
        copy[moves[k]] = other(player);
        if (getWinner(copy)) return moves[k];
        copy[moves[k]] = null;
      }
      return pick(moves);
    }
    var scored = [];
    var top = -Infinity;
    var work = board.slice();
    for (var m = 0; m < moves.length; m++) {
      work[moves[m]] = player;
      var s = minimax(work, other(player), player, 1, -Infinity, Infinity);
      work[moves[m]] = null;
      scored.push({ move: moves[m], score: s });
      if (s > top) top = s;
    }
    return pick(scored.filter(function (x) { return x.score === top; }).map(function (x) { return x.move; }));
  }

  return {
    LINES: LINES, LEVELS: LEVELS, emptyBoard: emptyBoard, getWinner: getWinner, isFull: isFull,
    availableMoves: availableMoves, isLegalMove: isLegalMove, isPlayer: isPlayer,
    applyMove: applyMove, bestMove: bestMove, other: other
  };
});
