# CampusVoice

**Your College. Your Community. Your AI.**

CampusVoice is a full-stack AI college ecosystem combining:
1. A college-specific social & academic community with branch/year subcommunities.
2. An academic notes & resource-sharing library.
3. A Google Gemini-powered RAG & Voice AI college assistant (English & Hindi).

## Tech Stack
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide Icons, React Router
- **Backend:** Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Functions (Node.js 20), Firebase Hosting
- **AI & Voice:** Google Gemini (`gemini-2.5-flash` + `text-embedding-004` + `pdf-parse`), Web Speech API & SpeechSynthesis API

## Running Locally

```bash
npm install
npm run dev
```

Without Firebase credentials in `.env`, CampusVoice transparently runs in **Local Demo Mode** using browser `localStorage` and local RAG retrieval over sample college data.

## Connecting Live Firebase & Gemini AI

1. Copy `.env.example` to `.env` and fill in your Firebase Web App config (`VITE_FIREBASE_*`).
2. Install Cloud Functions dependencies and set your Gemini API key secret:
   ```bash
   cd functions
   npm install
   firebase functions:secrets:set GEMINI_API_KEY
   ```
3. Deploy Firestore rules, Storage rules, indexes, Cloud Functions, and Hosting:
   ```bash
   firebase deploy
   ```
