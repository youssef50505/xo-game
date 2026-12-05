(function () {
  "use strict";
  var G = window.XOGame;

  var I18N = {
    en: { title: "XO", themeBtn: "Theme", mode: "Mode", vsCpu: "Vs Computer", vsPlayer: "Two Players",
      level: "Level", easy: "Easy", medium: "Medium", hard: "Hard", draws: "Draws", again: "New round",
      reset: "Reset score", turn: "Turn: {p}", win: "{p} wins", draw: "Draw", thinking: "Computer is thinking",
      cell: "Cell {n}, {v}", empty: "empty", board: "Board" },
    ar: { title: "إكس أو", themeBtn: "المظهر", mode: "الوضع", vsCpu: "ضد الكمبيوتر", vsPlayer: "لاعبان",
      level: "المستوى", easy: "سهل", medium: "متوسط", hard: "صعب", draws: "تعادل", again: "جولة جديدة",
      reset: "تصفير النتيجة", turn: "الدور: {p}", win: "فاز {p}", draw: "تعادل", thinking: "الكمبيوتر يفكر",
      cell: "الخانة {n}، {v}", empty: "فارغة", board: "اللوحة" }
  };

  var store = {
    get: function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
  };

  var state = {
    lang: store.get("xo.lang", /^ar/.test(navigator.language || "") ? "ar" : "en"),
    theme: store.get("xo.theme", window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
    mode: store.get("xo.mode", "cpu"), level: store.get("xo.level", "hard"),
    board: G.emptyBoard(), turn: "X", over: false, locked: false, startsFirst: "X",
    score: { X: 0, O: 0, D: 0 }
  };
  var human = "X", cpu = "O", cpuTimer = null;

  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $("board"), statusEl = $("status"), cells = [];
  var t = function (k, vars) {
    var s = I18N[state.lang][k] || k;
    Object.keys(vars || {}).forEach(function (n) { s = s.replace("{" + n + "}", vars[n]); });
    return s;
  };

  function buildBoard() {
    for (var i = 0; i < 9; i++) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "cell"; b.setAttribute("role", "gridcell");
      b.dataset.i = i; b.addEventListener("click", onCell);
      boardEl.appendChild(b); cells.push(b);
    }
  }

  function render(lastIndex) {
    var win = G.getWinner(state.board);
    cells.forEach(function (c, i) {
      var v = state.board[i];
      c.textContent = v || "";
      c.className = "cell" + (v ? " filled " + v.toLowerCase() : "") +
        (win && win.line.indexOf(i) > -1 ? " win" : "") + (i === lastIndex ? " pop" : "");
      c.disabled = !!v || state.over || state.locked;
      c.setAttribute("aria-label", t("cell", { n: i + 1, v: v || t("empty") }));
    });
    if (win) statusEl.textContent = t("win", { p: win.winner });
    else if (state.over) statusEl.textContent = t("draw");
    else if (state.locked) statusEl.textContent = t("thinking");
    else statusEl.textContent = t("turn", { p: state.turn });
    $("sx").textContent = state.score.X; $("so").textContent = state.score.O; $("sd").textContent = state.score.D;
    boardEl.setAttribute("aria-label", t("board"));
  }

  function play(i) {
    var next = G.applyMove(state.board, i, state.turn);
    if (!next) return false;
    state.board = next;
    var w = G.getWinner(next);
    if (w) { state.over = true; state.score[w.winner]++; }
    else if (G.isFull(next)) { state.over = true; state.score.D++; }
    else state.turn = G.other(state.turn);
    render(i);
    return true;
  }

  function maybeCpu() {
    if (state.mode !== "cpu" || state.over || state.turn !== cpu) return;
    state.locked = true; render();
    clearTimeout(cpuTimer);
    cpuTimer = setTimeout(function () {
      state.locked = false;
      if (state.over || state.turn !== cpu) { render(); return; }
      play(G.bestMove(state.board, cpu, state.level));
    }, 380);
  }

  function onCell(e) {
    if (state.over || state.locked) return;
    if (state.mode === "cpu" && state.turn !== human) return;
    if (play(+e.currentTarget.dataset.i)) maybeCpu();
  }

  function newRound() {
    clearTimeout(cpuTimer);
    state.board = G.emptyBoard(); state.over = false; state.locked = false;
    state.startsFirst = G.other(state.startsFirst); state.turn = state.startsFirst;
    render(); maybeCpu();
  }

  function applyStatic() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = state.theme;
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t(n.dataset.i18n); });
    $("lang").textContent = state.lang === "ar" ? "EN" : "AR";
    document.querySelectorAll("[data-mode]").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.mode === state.mode); });
    document.querySelectorAll("[data-level]").forEach(function (b) { b.setAttribute("aria-checked", b.dataset.level === state.level); });
    $("levelSeg").hidden = state.mode !== "cpu";
    document.title = state.lang === "ar" ? "إكس أو - لعبة" : "XO - Tic Tac Toe";
  }

  $("lang").addEventListener("click", function () {
    state.lang = state.lang === "ar" ? "en" : "ar"; store.set("xo.lang", state.lang); applyStatic(); render();
  });
  $("theme").addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark"; store.set("xo.theme", state.theme); applyStatic();
  });
  document.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.mode = b.dataset.mode; store.set("xo.mode", state.mode);
      state.score = { X: 0, O: 0, D: 0 }; state.startsFirst = "O"; applyStatic(); newRound();
    });
  });
  document.querySelectorAll("[data-level]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.level = b.dataset.level; store.set("xo.level", state.level); applyStatic(); state.startsFirst = "O"; newRound();
    });
  });
  $("again").addEventListener("click", newRound);
  $("reset").addEventListener("click", function () { state.score = { X: 0, O: 0, D: 0 }; render(); });

  buildBoard(); applyStatic(); render();
})();
