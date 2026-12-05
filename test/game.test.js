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
