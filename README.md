# Mafia - Social Deduction Game

A full-stack multiplayer Mafia game built with Next.js, Socket.io, and Tailwind CSS.

## Features
- **Real-time Multiplayer**: Powered by Socket.io.
- **Dynamic Phases**: Night (Actions), Day (Discussion), Voting.
- **Role Assignment**: Mafia, Detective, and Civilian roles.
- **Modern UI**: Dark theme, Framer Motion animations, and responsive design.
- **Lobby System**: Create or join rooms with unique codes.

## Tech Stack
- **Framework**: Next.js (App Router)
- **Styling**: Tailwind CSS
- **Real-time**: Socket.io
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation
1. Clone the repository or navigate to the project folder.
2. Install dependencies:
   ```bash
   npm install
   ```

### Running Locally
To run the project with the custom Socket.io server:
```bash
npm run dev
```
The game will be available at `http://localhost:3000`.

## Deployment

### Vercel / Netlify
As mentioned in the implementation plan, Vercel and Netlify do not support persistent WebSockets natively. For production, you have two main options:

1. **Self-Host**: Deploy to a platform that supports persistent Node.js processes (e.g., Railway, Heroku, Render, or a VPS).
2. **Websocket Service**: Refactor the `socket-context` to use a service like Pusher or Ably.

For this version, the `start` script is configured to run the custom server using `ts-node`:
```bash
npm run build
npm run start
```
