# XO

[![CI](https://github.com/youssef50505/xo-game/actions/workflows/ci.yml/badge.svg)](https://github.com/youssef50505/xo-game/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A Tic Tac Toe game that runs in the browser with no build step and no dependencies.

**Play it:** https://youssef50505.github.io/xo-game/

## Screenshots

A two-player round, light theme:

![A two-player round in the light theme](docs/screenshots/game.png)

Dark theme:

![The same board in the dark theme](docs/screenshots/dark.png)

Arabic, right to left:

![The board in Arabic, right to left](docs/screenshots/arabic.png)

## Features

- Play against the computer (Easy, Medium, Hard) or with two players on one device.
- Hard level uses minimax with alpha-beta pruning and never loses. A test plays every possible game.
- English and Arabic, with right-to-left layout and translated screen-reader labels.
- Light and dark theme, follows the system setting until you pick one, and remembers your choices.
- The score survives a page reload.
- Keyboard and screen reader friendly: real buttons, a live status line, labelled cells, visible focus,
  and arrow-key navigation inside the mode and level option groups.
- Respects reduced-motion settings. Fits a 320 px wide phone without horizontal scrolling.

## Run locally

```bash
git clone https://github.com/youssef50505/xo-game.git
cd xo-game
npm start        # serves the game on http://localhost:8080
npm test         # unit tests, Node 20 or newer
```

You can also open `index.html` directly in a browser; the game needs no server to run.

## Production

The game is static, so the production image is a small Node server that serves the files,
adds security headers and exposes a health endpoint.

```bash
# 1. production server, no dependencies
PORT=8080 npm start
curl -fsS http://127.0.0.1:8080/healthz   # {"status":"ok","uptime":1}
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/   # 200

# 2. container
docker build -t xo-game .
docker run --rm -p 8080:8080 xo-game
curl -fsS http://127.0.0.1:8080/healthz
```

`server.js` reads `PORT` (default `8080`) and `HOST` (default `0.0.0.0`). It refuses to serve
`server.js`, `package.json`, the tests and `.git`, and it answers `HEAD` as well as `GET`.
The Docker image runs as a non-root user and carries its own `HEALTHCHECK`.

## Tests

`npm test` runs `node --test test/game.test.js` (17 tests): winning lines, illegal moves,
AI behaviour at all three levels, a hard-vs-hard game that must end in a draw, and the
edge cases that used to crash the move picker.

## Project layout

| File | Purpose |
| --- | --- |
| `game.js` | Rules and AI. Pure functions, no DOM. |
| `app.js` | UI, translations, settings. |
| `index.html`, `style.css` | Page and styles. |
| `server.js` | Zero-dependency production server with `/healthz`. |
| `test/game.test.js` | Unit tests using `node:test`. |
| `Dockerfile` | Production image (Node 22 Alpine, non-root, health check). |
| `.github/workflows/ci.yml` | Runs the tests and a server smoke test on every push and pull request. |
| `docs/screenshots/` | Screenshots used by this README. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT, see [LICENSE](LICENSE).
