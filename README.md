# Echo AI Voice Agent

A responsive React + TypeScript voice-agent dashboard built with Vite. The current app is a **browser-side demo**, not a connected AI service.

## Requirements

- Node.js 18 or newer
- npm

## Getting started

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

The build runs TypeScript checking before creating the Vite production bundle.

## Demo capabilities

- Responsive workspace and conversation preview.
- Browser speech-to-text using `SpeechRecognition` or the WebKit-prefixed implementation when available. Recognized text is placed in the composer for review; it is not sent automatically.
- Browser text-to-speech for assistant messages using the Web Speech API.
- Conversation history stored locally in the browser, limited to the latest 100 messages, with an explicit clear action.
- Keyboard focus indicators and reduced-motion support.

### Browser and privacy notes

Speech recognition support varies by browser. If it is unavailable or microphone permission is denied, users can continue by typing. Microphone access is requested only after the user activates voice input. Browser speech services may process audio according to the browser vendor's policies; consult those policies before using this demo with sensitive information.

Conversation history is stored in this browser's `localStorage`; it is not synchronized to a server. Clearing the conversation removes the saved history on the next state update. Clearing site data or using another browser/device will remove or not include this local history.

## Connecting a real voice agent

The assistant response is currently a placeholder. To connect an AI service, route requests through a trusted backend that authenticates users, validates input, applies rate limits, and calls the model provider. Keep provider credentials and secrets on the server; never embed them in React code or client-exposed environment variables.

Before enabling a backend, define the API contract, error and timeout behavior, retention policy, and authorization model. The frontend should receive only the response data it needs.
