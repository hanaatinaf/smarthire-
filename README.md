# SmartHire

A full-stack job application tracker with AI-powered career analysis.

## Tech Stack

- **Frontend**: React + Vite
- **Backend**: Node.js + Express + SQLite (better-sqlite3)
- **AI**: Anthropic Claude API (claude-opus-4-5)

## Setup

### 1. Install dependencies

```bash
# From the root directory
npm run install:all
```

Or manually:
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and add your Anthropic API key:
```
ANTHROPIC_API_KEY=your_actual_api_key_here
```

Get your API key from: https://console.anthropic.com/

### 3. Run the app

Open two terminals:

**Terminal 1 – Backend:**
```bash
npm run dev:server
# Server runs on http://localhost:3001
```

**Terminal 2 – Frontend:**
```bash
npm run dev:client
# Client runs on http://localhost:5173
```

Then open http://localhost:5173 in your browser.

## Features

- Add and track job applications with company, role, description, status, and notes
- Status tracking: Applied, Phone Screen, Interview, Offer, Rejected
- AI-powered job description analysis via Claude:
  - Top 5 key skills/keywords
  - Match score based on your CS profile
  - Top 3 resume bullet points to emphasize
  - Cover letter tip
- Auto-saving notes
- Stats dashboard (total apps, interviews, offers, avg match score)
- Dark, professional UI

## Project Structure

```
smarthire/
├── client/          # React frontend (Vite)
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── server/          # Express backend
│   ├── index.js     # API routes
│   ├── db.js        # SQLite setup
│   ├── .env.example
│   └── package.json
└── package.json     # Root scripts
```
