import { useEffect, useRef, useState } from "react";

type SpeechResultEvent = {
  results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type Message = {
  role: "assistant" | "you";
  text: string;
  time: string;
};

const STORAGE_KEY = "echo-ai-conversation-v1";
const MAX_MESSAGES = 100;

function isMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<Message>;
  return (message.role === "assistant" || message.role === "you")
    && typeof message.text === "string"
    && typeof message.time === "string";
}

function loadMessages(): Message[] {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialMessages;
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isMessage)) return initialMessages;
    return parsed.slice(-MAX_MESSAGES);
  } catch {
    return initialMessages;
  }
}

const initialMessages: Message[] = [
  {
    role: "assistant",
    text: "Hello! I'm Echo, your AI voice assistant. What can I help you with today?",
    time: "Just now",
  },
];

function App() {
  const [messages, setMessages] = useState<Message[]>(loadMessages);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("Microphone is off");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionFailedRef = useRef(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Storage can be disabled or full; the conversation remains usable in memory.
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const clearConversation = () => {
    if (window.confirm("Clear this conversation from this browser?")) {
      setMessages(initialMessages);
    }
  };

  const sendMessage = () => {
    const text = input.trim();
    if (!text) return;

    setMessages((current) => [
      ...current,
      { role: "you" as const, text, time: "Just now" },
      {
        role: "assistant" as const,
        text: "Thanks for your message! Connect your voice-agent API to enable live AI responses.",
        time: "Just now",
      },
    ].slice(-MAX_MESSAGES));
    setInput("");
  };

  const toggleListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      setVoiceStatus("Microphone is off");
      return;
    }

    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceStatus("Speech recognition is not supported in this browser. You can still type below.");
      return;
    }

    try {
      const recognition = new Recognition();
      recognitionFailedRef.current = false;
      recognition.lang = navigator.language || "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .filter((result) => result.isFinal)
          .map((result) => result[0].transcript)
          .join(" ")
          .trim();
        if (transcript) setInput((current) => [current, transcript].filter(Boolean).join(" "));
      };
      recognition.onerror = (event) => {
        recognitionFailedRef.current = true;
        setVoiceStatus(event.error === "not-allowed"
          ? "Microphone permission was denied. Allow access in your browser settings."
          : "Speech recognition error: " + event.error);
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
        if (!recognitionFailedRef.current) setVoiceStatus("Microphone is off");
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      setVoiceStatus("Listening… speak clearly, then stop the microphone.");
    } catch {
      setVoiceStatus("Could not start the microphone. Check browser permissions and try again.");
      setIsListening(false);
    }
  };

  const speakMessage = (text: string) => {
    if (!("speechSynthesis" in window)) {
      setVoiceStatus("Speech playback is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = navigator.language || "en-US";
    window.speechSynthesis.speak(utterance);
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
              <p className="panel-description">Speak to fill the message composer, or use text-to-speech to hear Echo's replies. AI responses still require a backend connection.</p>

              <div className={`orb-wrap ${isListening ? "listening" : ""}`}>
                <div className="orb-ring ring-one" /><div className="orb-ring ring-two" />
                <div className="orb"><span>✳</span></div>
              </div>
              <button className={`mic-button ${isListening ? "recording" : ""}`} onClick={toggleListening} aria-pressed={isListening}>
                <span>{isListening ? "■" : "●"}</span> {isListening ? "Stop listening" : "Start voice input"}
              </button>
              <p className="mic-hint" role="status" aria-live="polite">{voiceStatus}</p>
            </article>

            <article className="panel conversation-panel">
              <div className="panel-top"><div><p className="eyebrow">LIVE PREVIEW</p><h2>Conversation</h2></div><div className="conversation-actions"><span className="conversation-count">{messages.length} messages</span><button className="speak-button" type="button" onClick={clearConversation} disabled={messages.length <= 1}>Clear</button></div></div>
              <div className="messages" aria-live="polite">
                {messages.map((message, index) => (
                  <div className={`message ${message.role === "you" ? "message-user" : ""}`} key={index}>
                    <div className="message-avatar">{message.role === "you" ? "Y" : "✳"}</div>
                    <div className="message-body">
                      <div className="message-meta"><strong>{message.role === "you" ? "You" : "Echo"}</strong><span>{message.time}</span></div>
                      <p>{message.text}</p>
                      {message.role === "assistant" && (
                        <button className="speak-button" type="button" onClick={() => speakMessage(message.text)} aria-label="Read Echo message aloud">▶ Listen</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <form className="message-form" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
                <label className="sr-only" htmlFor="message">Write a message</label>
                <input id="message" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Write a message..." />
                <button type="submit" aria-label="Send message" disabled={!input.trim()}>↑</button>
              </form>
              <p className="composer-note">Text preview only · Connect an AI API for real responses</p>
            </article>
          </section>

          <footer className="footer"><span>✳ echo.ai</span><span>Built for better conversations.</span><span>React + TypeScript starter</span></footer>
        </div>
      </section>
    </main>
  );
}

export default App;