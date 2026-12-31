# MyChess

Live at https://mychess-seven.vercel.app. Every push to `main` is deployed there by Vercel.

Chess training site: opening lessons, an explain mode, play against Stockfish, a review of chess.com games and puzzles made from your own mistakes.

- `site/` is the whole site, plain HTML, CSS and JavaScript.
- `build.cjs` copies it to `public/`, adds Stockfish.js 18 (GPL v3) from npm and builds the opening names from lichess-org/chess-openings.
- `vercel.json` relays `/cc/` to the public chess.com API, for browsers that block the direct call.
