# ConnectChat v4.3

Private real-time chat room platform built with React, Vite, Tailwind CSS, Express, and Socket.IO.

## Features

- Google OAuth user login
- Public and private key-protected rooms
- Real-time text, emoji, and GIF messaging
- Admin creator control panel
- In-memory runtime storage
- System monitoring, logs, and master reset controls

## Admin Credentials

- Username: `ABUUSUF5758`
- Password: `99775767`

## Setup

1. Copy `.env.example` to `.env` and set your Google OAuth client ID:
   ```
   VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run in development mode:
   ```bash
   npm run dev
   ```
4. Open the Vite URL (usually http://localhost:5173) and the API runs on http://localhost:3000.

## Production

```bash
npm run build
npm start
```

## Deployment Notes

Vercel serverless functions do not support persistent WebSocket connections. The included `vercel.json` routes all traffic to the Node server function. For production-grade WebSocket support, deploy to a traditional Node.js host (Render, Railway, VPS, etc.).
