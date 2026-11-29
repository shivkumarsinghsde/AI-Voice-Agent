# Echo AI Voice Agent

A responsive React + TypeScript starter dashboard for an AI voice-agent project, powered by Vite.

## Getting started

Requirements: Node.js 18 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## What's included

- Responsive voice-agent dashboard layout.
- Conversation preview with a local text-message demo.
- Listening-state visual toggle (presentation only; it does not record audio).
- TypeScript, React, and Vite configuration.

## Connecting a real voice agent

The UI is intentionally API-agnostic. Connect the message submit handler and microphone control in `src/App.tsx` to your backend or speech service. Keep API keys on the server; do not put secrets in frontend environment variables.

The current assistant reply is a placeholder so the interface works before a backend is configured.
