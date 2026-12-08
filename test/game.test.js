"use strict";
const test = require("node:test");
const assert = require("node:assert");
const G = require("../game.js");

const b = (s) => s.split("").map((c) => (c === "." ? null : c));

test("detects every winning line", () => {
  for (const line of G.LINES) {
    const board = G.emptyBoard();
    line.forEach((i) => (board[i] = "X"));
    assert.deepStrictEqual(G.getWinner(board), { winner: "X", line });
  }
});

test("no winner on an empty or drawn board", () => {
  assert.strictEqual(G.getWinner(G.emptyBoard()), null);
  const draw = b("XOXXOOOXX");
  assert.strictEqual(G.getWinner(draw), null);
  assert.ok(G.isFull(draw));
});

test("applyMove rejects taken cells, bad indexes and moves after a win", () => {
  const board = b("X........");
  assert.strictEqual(G.applyMove(board, 0, "O"), null);
  assert.strictEqual(G.applyMove(board, 9, "O"), null);
  assert.strictEqual(G.applyMove(b("XXX.OO..."), 6, "O"), null);
  const next = G.applyMove(board, 4, "O");
  assert.strictEqual(next[4], "O");
  assert.strictEqual(board[4], null, "input board is not mutated");
});

test("medium AI takes a win, then blocks", () => {
  assert.strictEqual(G.bestMove(b("OO.XX...."), "O", "medium"), 2);
  assert.strictEqual(G.bestMove(b("XX..O...."), "O", "medium"), 2);
});

test("hard AI blocks a fork-less threat and wins when it can", () => {
  assert.strictEqual(G.bestMove(b("XX..O...."), "O", "hard"), 2);
  assert.strictEqual(G.bestMove(b("OO.XX...."), "O", "hard"), 2);
});

test("hard AI never loses against any opponent play", () => {
  function explore(board, turn, ai) {
    const w = G.getWinner(board);
    if (w) { assert.notStrictEqual(w.winner, G.other(ai), "AI lost"); return; }
    if (G.isFull(board)) return;
    if (turn === ai) {
      explore(G.applyMove(board, G.bestMove(board, ai, "hard"), ai), G.other(ai), ai);
    } else {
      for (const m of G.availableMoves(board)) explore(G.applyMove(board, m, turn), ai, ai);
    }
  }
  explore(G.emptyBoard(), "X", "X");
  explore(G.emptyBoard(), "X", "O");
});

test("easy AI always returns a legal move", () => {
  const board = b("XO.XO....");
  for (let i = 0; i < 50; i++) assert.ok(G.availableMoves(board).includes(G.bestMove(board, "X", "easy")));
});

test("applyMove rejects a bad player, a float and a non-number index", () => {
  const board = G.emptyBoard();
  assert.strictEqual(G.applyMove(board, 0, "Y"), null);
  assert.strictEqual(G.applyMove(board, 0, undefined), null);
  assert.strictEqual(G.applyMove(board, 1.5, "X"), null);
  assert.strictEqual(G.applyMove(board, NaN, "X"), null);
  assert.strictEqual(G.applyMove(board, "2", "X"), null);
  assert.strictEqual(G.applyMove(board, -1, "X"), null);
  assert.strictEqual(G.isLegalMove(board, 4), true);
  assert.strictEqual(G.isLegalMove(board, 4.5), false);
});

test("isFull is false with one empty cell left", () => {
  assert.strictEqual(G.isFull(b("XOXXOOOXX")), true);
  assert.strictEqual(G.isFull(b("XOXXOOOX.")), false);
  assert.strictEqual(G.isFull(G.emptyBoard()), false);
});

test("bestMove returns -1 on a full board", () => {
  assert.strictEqual(G.bestMove(b("XOXXOOOXX"), "X", "hard"), -1);
});

test("bestMove never indexes past the move list when rng returns 1", () => {
  const board = b("X........");
  const move = G.bestMove(board, "O", "easy", () => 1);
  assert.ok(G.availableMoves(board).includes(move), "expected a legal move, got " + move);
});

test("an unknown level falls back to medium instead of crashing", () => {
  const board = b("OO.XX....");
  assert.strictEqual(G.bestMove(board, "O", "impossible"), 2);
});

test("medium AI plays a random legal move when there is nothing to win or block", () => {
  const board = b("X........");
  const move = G.bestMove(board, "O", "medium", () => 0);
  assert.ok(G.availableMoves(board).includes(move));
});

test("hard AI does not mutate the board it is given", () => {
  const board = b("X...O....");
  const copy = board.slice();
  G.bestMove(board, "X", "hard");
  assert.deepStrictEqual(board, copy);
});

test("getWinner ignores empty cells that line up", () => {
  assert.strictEqual(G.getWinner(b("...X.....")), null);
  assert.deepStrictEqual(G.getWinner(b("X..X..X..")), { winner: "X", line: [0, 3, 6] });
});

test("other() flips the player and LEVELS lists the three difficulties", () => {
  assert.strictEqual(G.other("X"), "O");
  assert.strictEqual(G.other("O"), "X");
  assert.deepStrictEqual(G.LEVELS, ["easy", "medium", "hard"]);
});

test("a full game of hard vs hard always ends in a draw", () => {
  let board = G.emptyBoard();
  let turn = "X";
  while (!G.getWinner(board) && !G.isFull(board)) {
    board = G.applyMove(board, G.bestMove(board, turn, "hard"), turn);
    turn = G.other(turn);
  }
  assert.strictEqual(G.getWinner(board), null);
  assert.strictEqual(G.isFull(board), true);
});
