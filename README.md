# Real-Time Chess

[![CI](https://github.com/din-arr/Real-Time-Chess-/actions/workflows/ci.yml/badge.svg)](https://github.com/din-arr/Real-Time-Chess-/actions/workflows/ci.yml)

A browser-based chess project exploring multiplayer game synchronization, interactive chessboards and bot opponents using Next.js and WebSockets.

**[Live frontend demo](https://chess-q4ps.vercel.app/)** · [WebSocket server](backend/server.js)

## Features

- Create a game and share its game ID with another player.
- Join a game by ID and exchange board updates using WebSockets.
- Interactive chessboard, move history, board orientation toggle and reset controls.
- Configurable bot opponents and client-side chess rules.
- Responsive layout with connection notifications.

## Technology

Next.js 14, React 18, TypeScript, Tailwind CSS, chess.js, chessboardjsx, Node.js and the `ws` WebSocket library.

## Architecture

```mermaid
flowchart LR
    A["Player A: Next.js UI"] <-->|"JSON / WebSocket"| S["Node.js WebSocket server"]
    B["Player B: Next.js UI"] <-->|"JSON / WebSocket"| S
    S <--> M["In-memory game map: ID, FEN, sockets, colors"]
    A --> E["Client chess engine"]
    B --> F["Client chess engine"]
```

The server handles room creation, joining and move relay. FEN (Forsyth–Edwards Notation) represents a board position. On a move, the server stores the received FEN and forwards it to other sockets in that room. The browser handles chess rules and rendering.

| Client message | Purpose |
| --- | --- |
| `create` | Create an in-memory game and return a game ID and color |
| `join` | Join an existing game and receive its stored position |
| `move` | Send a move and updated FEN to other game participants |

## Local development

Prerequisite: Node.js 18+ and npm.

```bash
git clone https://github.com/din-arr/Real-Time-Chess-.git
cd Real-Time-Chess-
cd backend
npm ci
npm start
```

The backend listens on port 8080 by default. In a second terminal, from the repository root:

```bash
cd my-app
npm ci
npm run dev
```

Open http://localhost:3000. For a fully local multiplayer test, change the hosted WebSocket URL inside `setupWebSocket` in [chessgame.tsx](my-app/app/()/components/board/component/chessgame.tsx) to `ws://localhost:8080`. The frontend currently hardcodes its remote endpoint.

## Try the multiplayer flow

Open the frontend in two browser windows, select **Click for Play**, create a game, and share the resulting game ID with the other window. Select **Join Game** in the second window. This is an experimental flow; the start handshake and player assignment need further testing and fixes.

## Repository structure

```text
backend/
  server.js          WebSocket server and room state
my-app/
  app/               Next.js application and game components
  components/        Shared UI
  public/            Chess piece and bot assets
```

## Engineering limitations and roadmap

- Enforce legal moves and turn ownership on the server instead of trusting client FEN.
- Fix the start handshake, joining/color assignment and duplicate move events.
- Make the WebSocket URL configurable; add automated multiplayer integration tests.
- Add persistent room state, robust reconnection and room-scoped notifications.

This project is a learning-oriented prototype rather than a production chess service. The hosted demo is linked from repository metadata; availability has not been independently tested.

## Contributing

Issues and pull requests are welcome. For a bug report, include the browser, game flow, expected behavior and actual behavior.

## Automated tests

Run the regression suite locally:

```bash
cd backend && npm ci && node --test test/server.test.mjs
```

The same suite runs on GitHub Actions for pushes to main and pull requests.
