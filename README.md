# Real-time Collaborative Spreadsheet Editor

A full-featured collaborative spreadsheet editor with real-time synchronization, formula support, styling, and export capabilities.

## Features

- ✅ Multi-user real-time editing with WebSockets
- ✅ Excel-like grid interface
- ✅ Formula support (SUM, AVERAGE, IF, etc.)
- ✅ Cell styling and formatting
- ✅ CSV/Excel export
- ✅ Version history with undo/redo
- ✅ Docker support
- ✅ Render deployment ready

## Tech Stack

- **Backend**: Node.js, Express, Socket.io
- **Frontend**: React, TypeScript (optional), CSS
- **Real-time**: WebSocket (Socket.io)
- **Export**: xlsx library

## Installation

### Option 1: Using npm scripts

```bash
npm run install-all
npm run dev
```

### Option 2: Manual installation

```bash
# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

## Development

Start both server and client in development mode:

```bash
npm run dev
```

- Server runs on: http://localhost:5000
- Client runs on: http://localhost:3000

## Production Build

```bash
npm run build
npm start
```

## Docker

### Build and run with Docker Compose

```bash
docker-compose up --build
```

### Build Docker image

```bash
docker build -t collaborative-spreadsheet .
docker run -p 5000:5000 collaborative-spreadsheet
```

## Deployment on Render

### Quick Start
See **[RENDER_QUICK_START.md](./RENDER_QUICK_START.md)** for 5-minute deployment guide.

### Detailed Guide
See **[RENDER_DEPLOYMENT_GUIDE.md](./RENDER_DEPLOYMENT_GUIDE.md)** for complete step-by-step instructions.

### Quick Steps
1. Push code to GitHub
2. Connect repository to Render
3. Render auto-detects `render.yaml` configuration
4. Deploy! Your app will be live in 5-10 minutes

**Note**: Free tier has limitations (services spin down after inactivity). Consider upgrading to Starter plan ($7/month) for production use.

## Project Structure

```
.
├── server/          # Node.js backend
│   ├── index.js     # Express server
│   ├── socket.js    # WebSocket server
│   ├── models/      # Data models
│   ├── utils/       # Utilities (formula engine, etc.)
│   └── routes/      # API routes
├── client/          # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── utils/
│   │   └── App.js
│   └── public/
└── docker-compose.yml
```

## License

MIT

