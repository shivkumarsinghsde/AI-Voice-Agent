export type Message = {
  role: "assistant" | "you";
  text: string;
  time: string;
};

export const STORAGE_KEY = "echo-ai-conversation-v1";
export const MAX_MESSAGES = 100;
export const MAX_MESSAGE_LENGTH = 10_000;
export const MAX_TIMESTAMP_LENGTH = 100;

export const initialMessages: Message[] = [
  {
    role: "assistant",
    text: "Hello! I'm Echo, your AI voice assistant. What can I help you with today?",
    time: "Just now",
  },
];

type ConversationStorage = Pick<Storage, "getItem" | "setItem">;

function createInitialMessages(): Message[] {
  return initialMessages.map((message) => ({ ...message }));
}

function getBrowserStorage(): ConversationStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function isMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object") return false;

  const message = value as Partial<Message>;
  return (message.role === "assistant" || message.role === "you")
    && typeof message.text === "string"
    && message.text.trim().length > 0
    && message.text.length <= MAX_MESSAGE_LENGTH
    && typeof message.time === "string"
    && message.time.trim().length > 0
    && message.time.length <= MAX_TIMESTAMP_LENGTH;
}

export function loadMessages(
  storage: ConversationStorage | null = getBrowserStorage(),
): Message[] {
  if (!storage) return createInitialMessages();

  try {
    const saved = storage.getItem(STORAGE_KEY);
    if (!saved) return createInitialMessages();

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return createInitialMessages();

    // Preserve usable history when only some persisted records are malformed.
    const validMessages = parsed.filter(isMessage).slice(-MAX_MESSAGES);
    return validMessages.length > 0 ? validMessages : createInitialMessages();
  } catch {
    return createInitialMessages();
  }
}

export function saveMessages(
  messages: Message[],
  storage: ConversationStorage | null = getBrowserStorage(),
): void {
  if (!storage) return;

  try {
    const validMessages = messages.filter(isMessage).slice(-MAX_MESSAGES);
    storage.setItem(STORAGE_KEY, JSON.stringify(validMessages));
  } catch {
    // Storage can be disabled or full; the in-memory conversation remains usable.
  }
}
