import { describe, expect, it } from "vitest";
import {
  initialMessages,
  isMessage,
  loadMessages,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES,
  MAX_TIMESTAMP_LENGTH,
  saveMessages,
  STORAGE_KEY,
  type Message,
} from "./conversation-storage";

function createStorage(initialValue: string | null = null) {
  let value = initialValue;
  return {
    getItem: (_key: string) => value,
    setItem: (_key: string, nextValue: string) => { value = nextValue; },
    read: () => value,
  };
}

function message(index: number): Message {
  return { role: "you", text: `Message ${index}`, time: "Just now" };
}

describe("conversation storage", () => {
  it("accepts only messages with supported roles and bounded non-empty fields", () => {
    expect(isMessage(message(1))).toBe(true);
    expect(isMessage({ role: "system", text: "hidden", time: "now" })).toBe(false);
    expect(isMessage({ role: "you", text: 42, time: "now" })).toBe(false);
    expect(isMessage({ role: "you", text: "", time: "now" })).toBe(false);
    expect(isMessage({ role: "you", text: "   ", time: "now" })).toBe(false);
    expect(isMessage({ role: "you", text: "hello", time: "" })).toBe(false);
    expect(isMessage({ role: "you", text: "hello", time: "   " })).toBe(false);
    expect(isMessage(null)).toBe(false);
  });

  it("enforces the timestamp length boundary", () => {
    expect(isMessage({ ...message(1), time: "t".repeat(MAX_TIMESTAMP_LENGTH) })).toBe(true);
    expect(isMessage({ ...message(2), time: "t".repeat(MAX_TIMESTAMP_LENGTH + 1) })).toBe(false);
  });

  it("rejects messages that exceed the persisted text limit", () => {
    expect(isMessage(message(1))).toBe(true);
    expect(isMessage({ ...message(2), text: "x".repeat(MAX_MESSAGE_LENGTH + 1) })).toBe(false);
  });

  it("returns the initial conversation when storage is empty or unavailable", () => {
    expect(loadMessages(createStorage())).toEqual(initialMessages);
    expect(loadMessages(null)).toEqual(initialMessages);
  });

  it("returns independent fallback arrays so callers cannot mutate future loads", () => {
    const first = loadMessages(null);
    first[0].text = "Mutated by a caller";

    expect(loadMessages(null)).toEqual(initialMessages);
    expect(loadMessages(createStorage("{invalid"))).toEqual(initialMessages);
  });

  it("does not expose the exported initial message objects through fallback loads", () => {
    const first = loadMessages(createStorage());
    first[0].text = "Changed";

    expect(initialMessages[0].text).toContain("Hello! I'm Echo");
    expect(loadMessages(createStorage())[0].text).toContain("Hello! I'm Echo");
  });

  it("recovers valid records from a partially corrupted conversation", () => {
    const saved = [message(1), { nope: true }, message(2), {
      role: "you",
      text: "x".repeat(MAX_MESSAGE_LENGTH + 1),
      time: "now",
    }];

    expect(loadMessages(createStorage(JSON.stringify(saved)))).toEqual([
      message(1),
      message(2),
    ]);
  });

  it("falls back when a stored collection contains no valid messages", () => {
    expect(loadMessages(createStorage(JSON.stringify([{ nope: true }]))))
      .toEqual(initialMessages);
  });

  it("recovers from malformed JSON", () => {
    expect(loadMessages(createStorage("{not-json"))).toEqual(initialMessages);
  });

  it("restores only the newest 100 valid messages", () => {
    const saved = Array.from({ length: MAX_MESSAGES + 5 }, (_, index) => message(index));
    const restored = loadMessages(createStorage(JSON.stringify(saved)));

    expect(restored).toHaveLength(MAX_MESSAGES);
    expect(restored[0].text).toBe("Message 5");
    expect(restored[restored.length - 1].text).toBe("Message 104");
  });

  it("persists only the newest 100 messages", () => {
    const storage = createStorage();
    saveMessages(Array.from({ length: MAX_MESSAGES + 2 }, (_, index) => message(index)), storage);

    const persisted = JSON.parse(storage.read() ?? "[]") as Message[];
    expect(storage.read()).not.toBeNull();
    expect(persisted).toHaveLength(MAX_MESSAGES);
    expect(persisted[0].text).toBe("Message 2");
    expect(persisted[persisted.length - 1].text).toBe("Message 101");
    expect(STORAGE_KEY).toBe("echo-ai-conversation-v1");
  });

  it("filters invalid and oversized records before writing storage", () => {
    const storage = createStorage();
    const unsafeMessages = [
      message(1),
      { role: "system", text: "not a supported role", time: "now" },
      { role: "you", text: "x".repeat(MAX_MESSAGE_LENGTH + 1), time: "now" },
      { role: "assistant", text: "Valid assistant reply", time: "now" },
    ] as Message[];

    saveMessages(unsafeMessages, storage);

    expect(JSON.parse(storage.read() ?? "[]")).toEqual([
      message(1),
      { role: "assistant", text: "Valid assistant reply", time: "now" },
    ]);
  });

  it("keeps storage read and write failures non-fatal", () => {
    const failingStorage = {
      getItem: () => { throw new Error("read blocked"); },
      setItem: () => { throw new Error("quota exceeded"); },
    };

    expect(loadMessages(failingStorage)).toEqual(initialMessages);
    expect(() => saveMessages([message(1)], failingStorage)).not.toThrow();
  });
});
