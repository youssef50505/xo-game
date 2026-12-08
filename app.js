(function () {
  "use strict";
  var G = window.XOGame;

  var I18N = {
    en: { title: "XO", themeBtn: "Theme", themeLabel: "Switch colour theme", langLabel: "Switch to Arabic",
      mode: "Mode", vsCpu: "Vs Computer", vsPlayer: "Two Players", level: "Level", easy: "Easy", medium: "Medium",
      hard: "Hard", draws: "Draws", again: "New round", reset: "Reset score", turn: "Turn: {p}", win: "{p} wins",
      draw: "Draw", thinking: "Computer is thinking", cell: "Cell {n}, {v}", empty: "empty", board: "Board",
      scoreX: "X score", scoreO: "O score", scoreD: "Draws" },
    ar: { title: "إكس أو", themeBtn: "المظهر", themeLabel: "تبديل مظهر الألوان", langLabel: "التبديل إلى الإنجليزية",
      mode: "الوضع", vsCpu: "ضد الكمبيوتر", vsPlayer: "لاعبان", level: "المستوى", easy: "سهل", medium: "متوسط",
      hard: "صعب", draws: "تعادل", again: "جولة جديدة", reset: "تصفير النتيجة", turn: "الدور: {p}", win: "فاز {p}",
      draw: "تعادل", thinking: "الكمبيوتر يفكر", cell: "الخانة {n}، {v}", empty: "فارغة", board: "اللوحة",
      scoreX: "نتيجة إكس", scoreO: "نتيجة أو", scoreD: "التعادلات" }
  };

  var store = {
    get: function (k, d) {
      try { var v = window.localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ }
    }
  };

  function loadScore() {
    try {
      var raw = store.get("xo.score", "");
      var p = raw ? JSON.parse(raw) : null;
      if (p && typeof p.X === "number" && typeof p.O === "number" && typeof p.D === "number") {
        return { X: p.X, O: p.O, D: p.D };
      }
    } catch (e) { /* corrupt value, start fresh */ }
    return { X: 0, O: 0, D: 0 };
  }

  var prefersDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  var state = {
    lang: store.get("xo.lang", /^ar/.test(navigator.language || "") ? "ar" : "en"),
    theme: store.get("xo.theme", prefersDark && prefersDark.matches ? "dark" : "light"),
    mode: store.get("xo.mode", "cpu"),
    level: store.get("xo.level", "hard"),
    board: G.emptyBoard(), turn: "X", over: false, locked: false, startsFirst: "X",
    score: loadScore()
  };
  if (G.LEVELS.indexOf(state.level) === -1) state.level = "hard";
  if (state.mode !== "cpu" && state.mode !== "pvp") state.mode = "cpu";

  var human = "X", cpu = "O", cpuTimer = null;

  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $("board"), statusEl = $("status"), cells = [];
  var t = function (k, vars) {
    var table = I18N[state.lang] || I18N.en;
    var s = table[k] || I18N.en[k] || k;
    Object.keys(vars || {}).forEach(function (n) { s = s.replace("{" + n + "}", vars[n]); });
    return s;
  };

  function buildBoard() {
    boardEl.innerHTML = "";
    cells = [];
    for (var i = 0; i < 9; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "cell";
      b.dataset.i = String(i);
      b.addEventListener("click", onCell);
      boardEl.appendChild(b);
      cells.push(b);
    }
  }

  function render(lastIndex) {
    var win = G.getWinner(state.board);
    var blocked = state.over || state.locked;
    cells.forEach(function (c, i) {
      var v = state.board[i];
      var inWinLine = !!win && win.line.indexOf(i) > -1;
      c.textContent = v || "";
      c.className = "cell" + (v ? " filled " + v.toLowerCase() : "") +
        (inWinLine ? " win" : "") + (i === lastIndex ? " pop" : "");
      var off = !!v || blocked;
      c.setAttribute("aria-disabled", off ? "true" : "false");
      c.tabIndex = off ? -1 : 0;
      c.setAttribute("aria-label", t("cell", { n: i + 1, v: v || t("empty") }));
    });
    if (win) statusEl.textContent = t("win", { p: win.winner });
    else if (state.over) statusEl.textContent = t("draw");
    else if (state.locked) statusEl.textContent = t("thinking");
    else statusEl.textContent = t("turn", { p: state.turn });
    $("sx").textContent = state.score.X;
    $("so").textContent = state.score.O;
    $("sd").textContent = state.score.D;
    boardEl.setAttribute("aria-label", t("board"));
    $("scoreX").setAttribute("aria-label", t("scoreX") + ": " + state.score.X);
    $("scoreO").setAttribute("aria-label", t("scoreO") + ": " + state.score.O);
    $("scoreD").setAttribute("aria-label", t("scoreD") + ": " + state.score.D);
  }

  function saveScore() { store.set("xo.score", JSON.stringify(state.score)); }

  function play(i) {
    var next = G.applyMove(state.board, i, state.turn);
    if (!next) return false;
    state.board = next;
    var w = G.getWinner(next);
    if (w) { state.over = true; state.score[w.winner] += 1; saveScore(); }
    else if (G.isFull(next)) { state.over = true; state.score.D += 1; saveScore(); }
    else state.turn = G.other(state.turn);
    render(i);
    return true;
  }

  function maybeCpu() {
    if (state.mode !== "cpu" || state.over || state.turn !== cpu) return;
    state.locked = true;
    render();
    clearTimeout(cpuTimer);
    cpuTimer = setTimeout(function () {
      state.locked = false;
      if (state.over || state.turn !== cpu) { render(); return; }
      play(G.bestMove(state.board, cpu, state.level));
    }, 380);
  }

  function onCell(e) {
    var cell = e.currentTarget;
    if (cell.getAttribute("aria-disabled") === "true") return;
    if (state.over || state.locked) return;
    if (state.mode === "cpu" && state.turn !== human) return;
    if (play(Number(cell.dataset.i))) maybeCpu();
  }

  function newRound() {
    clearTimeout(cpuTimer);
    state.board = G.emptyBoard();
    state.over = false;
    state.locked = false;
    state.startsFirst = G.other(state.startsFirst);
    state.turn = state.startsFirst;
    render();
    maybeCpu();
  }

  function syncRadio(seg, attr, value) {
    Array.prototype.forEach.call(seg.querySelectorAll("[data-" + attr + "]"), function (b) {
      var on = b.dataset[attr] === value;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
  }

  function wireRadio(seg, attr, current, onPick) {
    var opts = Array.prototype.slice.call(seg.querySelectorAll("[data-" + attr + "]"));
    var select = function (b) { onPick(b.dataset[attr]); syncRadio(seg, attr, b.dataset[attr]); };
    opts.forEach(function (b, idx) {
      b.addEventListener("click", function () { select(b); });
      b.addEventListener("keydown", function (e) {
        var next = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % opts.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + opts.length) % opts.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = opts.length - 1;
        else if (e.key === " " || e.key === "Enter") { e.preventDefault(); select(b); return; }
        if (next < 0) return;
        e.preventDefault();
        opts[next].focus();
        select(opts[next]);
      });
    });
    syncRadio(seg, attr, current);
  }

  function applyStatic() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = state.theme;
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t(n.dataset.i18n); });
    var langBtn = $("lang");
    langBtn.textContent = state.lang === "ar" ? "EN" : "AR";
    langBtn.setAttribute("aria-label", t("langLabel"));
    $("theme").setAttribute("aria-label", t("themeLabel"));
    $("levelSeg").hidden = state.mode !== "cpu";
    document.title = state.lang === "ar" ? "إكس أو - لعبة" : "XO - Tic Tac Toe";
    var meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute("content", state.lang === "ar"
        ? "لعبة إكس أو بسيطة وسهلة الوصول، بخصم كمبيوتر لا يُهزم، بالعربية والإنجليزية."
        : "A clean, accessible Tic Tac Toe game with an unbeatable computer opponent. English and Arabic.");
    }
  }

  $("lang").addEventListener("click", function () {
    state.lang = state.lang === "ar" ? "en" : "ar";
    store.set("xo.lang", state.lang);
    applyStatic();
    render();
  });

  $("theme").addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    store.set("xo.theme", state.theme);
    applyStatic();
  });

  if (prefersDark && prefersDark.addEventListener) {
    prefersDark.addEventListener("change", function (e) {
      if (store.get("xo.theme", "")) return; // the player picked a theme explicitly
      state.theme = e.matches ? "dark" : "light";
      applyStatic();
    });
  }

  wireRadio($("modeSeg"), "mode", state.mode, function (mode) {
    if (mode === state.mode) return;
    state.mode = mode;
    store.set("xo.mode", mode);
    state.score = { X: 0, O: 0, D: 0 };
    saveScore();
    state.startsFirst = "O";
    applyStatic();
    newRound();
  });

  wireRadio($("levelSeg"), "level", state.level, function (level) {
    if (level === state.level) return;
    state.level = level;
    store.set("xo.level", level);
    state.startsFirst = "O";
    newRound();
  });

  $("again").addEventListener("click", newRound);
  $("reset").addEventListener("click", function () {
    state.score = { X: 0, O: 0, D: 0 };
    saveScore();
    render();
  });

  buildBoard();
  applyStatic();
  render();
})();
