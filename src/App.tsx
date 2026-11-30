import { useEffect, useState } from "react";

type Message = {
  role: "assistant" | "you";
  text: string;
  createdAt: number;
};

const STORAGE_KEY = "echo.ai.messages.v1";
const MAX_STORED_MESSAGES = 100;

const initialMessages: Message[] = [
  {
    role: "assistant",
    text: "Hello! I'm Echo, your AI voice assistant. What can I help you with today?",
    createdAt: Date.now(),
  },
];

function isMessage(value: unknown): value is Message {
  if (typeof value !== "object" || value === null) return false;

  const candidate = value as Record<string, unknown>;
  return (
    (candidate.role === "assistant" || candidate.role === "you") &&
    typeof candidate.text === "string" &&
    typeof candidate.createdAt === "number" &&
    Number.isFinite(new Date(candidate.createdAt).getTime())
  );
}

function loadMessages(): Message[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialMessages;

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return initialMessages;

    const restored = parsed.filter(isMessage).slice(-MAX_STORED_MESSAGES);
    return restored.length > 0 ? restored : initialMessages;
  } catch {
    // Storage may be unavailable or contain invalid JSON.
    return initialMessages;
  }
}

function formatMessageTime(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(timestamp);
}

function App() {
  const [messages, setMessages] = useState<Message[]>(loadMessages);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Keep the conversation usable when browser storage is disabled or full.
    }
  }, [messages]);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);

  const sendMessage = () => {
    const text = input.trim();
    if (!text) return;

    const createdAt = Date.now();
    setMessages((current) =>
      [
        ...current,
        { role: "you", text, createdAt },
        {
          role: "assistant",
          text: "Thanks for your message! Connect your voice-agent API to enable live AI responses.",
          createdAt,
        },
      ].slice(-MAX_STORED_MESSAGES),
    );
    setInput("");
  };

  const toggleListening = () => {
    setIsListening((current) => !current);
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Echo home">
          <span className="brand-mark">✳</span>
          <span>echo<span className="brand-light">.ai</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <button className="nav-item active"><span>◫</span> Overview</button>
        <button className="nav-item"><span>◉</span> Conversations</button>
        <button className="nav-item"><span>⌘</span> Integrations</button>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <strong>Need a hand?</strong>
            <p>Explore the docs to connect your agent.</p>
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API" target="_blank" rel="noreferrer">Read the guide ↗</a>
          </div>
          <div className="profile">
            <div className="avatar">S</div>
            <div><strong>My workspace</strong><small>Free plan</small></div>
            <span className="profile-menu">···</span>
          </div>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>Overview</strong></div>
          <div className="topbar-right"><span className="status-dot" /> All systems normal <div className="top-avatar">S</div></div>
        </header>

        <div className="content-wrap">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">YOUR AI WORKSPACE</p>
              <h1>Good to see you.</h1>
              <p className="subheading">Your voice assistant is ready when you are.</p>
            </div>
            <div className="date-pill">✦ &nbsp; AI VOICE STUDIO</div>
          </section>

          <section className="stats-grid" aria-label="Workspace statistics">
            <article className="stat-card"><div className="stat-heading">Total conversations <span>↗</span></div><div className="stat-value">—</div><div className="stat-note">Connect an agent to get started</div></article>
            <article className="stat-card"><div className="stat-heading">Minutes used <span>◷</span></div><div className="stat-value">0 <small>min</small></div><div className="stat-note">Your usage will appear here</div></article>
            <article className="stat-card"><div className="stat-heading">Agent status <span>◉</span></div><div className="stat-value"><span className="status-badge">● Not connected</span></div><div className="stat-note">API connection required</div></article>
          </section>

          <section className="studio-grid">
            <article className="panel voice-panel">
              <div className="panel-top"><div><p className="eyebrow">VOICE PLAYGROUND</p><h2>Talk to Echo</h2></div><span className="live-tag"><i /> DEMO MODE</span></div>
              <p className="panel-description">Try the interface below. Live speech and AI replies can be enabled by connecting your backend.</p>

              <div className={`orb-wrap ${isListening ? "listening" : ""}`}>
                <div className="orb-ring ring-one" /><div className="orb-ring ring-two" />
                <div className="orb"><span>✳</span></div>
              </div>
              <button className={`mic-button ${isListening ? "recording" : ""}`} onClick={toggleListening} aria-pressed={isListening}>
                <span>{isListening ? "■" : "●"}</span> {isListening ? "Stop demo" : "Start a demo"}
              </button>
              <p className="mic-hint">{isListening ? "Demo mode is active — no audio is being recorded." : "Press to preview the listening state"}</p>
            </article>

            <article className="panel conversation-panel">
              <div className="panel-top"><div><p className="eyebrow">LIVE PREVIEW</p><h2>Conversation</h2></div><span className="conversation-count">{messages.length} messages</span></div>
              <div className="messages" aria-live="polite">
                {messages.map((message, index) => (
                  <div className={`message ${message.role === "you" ? "message-user" : ""}`} key={`${message.createdAt}-${index}`}>
                    <div className="message-avatar">{message.role === "you" ? "Y" : "✳"}</div>
                    <div className="message-body"><div className="message-meta"><strong>{message.role === "you" ? "You" : "Echo"}</strong><span>{formatMessageTime(message.createdAt)}</span></div><p>{message.text}</p></div>
                  </div>
                ))}
              </div>
              <form className="message-form" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
                <label className="sr-only" htmlFor="message">Write a message</label>
                <input id="message" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Write a message..." />
                <button type="submit" aria-label="Send message" disabled={!input.trim()}>↑</button>
              </form>
              <p className="composer-note">Text preview only · History is saved in this browser</p>
            </article>
          </section>

          <footer className="footer"><span>✳ echo.ai</span><span>Built for better conversations.</span><span>React + TypeScript starter</span></footer>
        </div>
      </section>
    </main>
  );
}

export default App;