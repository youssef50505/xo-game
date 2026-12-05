# XO

[![CI](https://github.com/youssef50505/xo-game/actions/workflows/ci.yml/badge.svg)](https://github.com/youssef50505/xo-game/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A clean Tic Tac Toe game that runs in the browser. No build step, no dependencies.

**Play it:** https://youssef50505.github.io/xo-game/

## Features

- Play against the computer (Easy, Medium, Hard) or with two players on one device.
- Hard level uses minimax with alpha-beta pruning and never loses. A test checks every possible game.
- English and Arabic, with right-to-left layout.
- Light and dark theme, remembers your choices.
- Keyboard and screen reader friendly: real buttons, live status, labelled cells, visible focus.
- Respects reduced-motion settings. Works on phones.

## Run locally

```bash
git clone https://github.com/youssef50505/xo-game.git
cd xo-game
npm start        # or open index.html directly
npm test         # Node 18+
```

## Project layout

| File | Purpose |
| --- | --- |
| `game.js` | Rules and AI. Pure functions, no DOM. |
| `app.js` | UI, translations, settings. |
| `index.html`, `style.css` | Page and styles. |
| `test/game.test.js` | Unit tests using `node:test`. |
| `.github/workflows/ci.yml` | Runs the tests on every push and pull request. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT, see [LICENSE](LICENSE).
