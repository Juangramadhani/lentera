export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: number;
}

export type TurnType = "pembuka" | "respons" | "balasan" | "penutup" | "moderator";

export interface DebateTurn {
  id: string;
  speakerId: string;
  speakerName: string;
  text: string;
  timestamp: number;
  turnType: TurnType;
  round: number;
}

export interface DebateSession {
  char1Id: string;
  char2Id: string;
  topic: string;
  turns: DebateTurn[];
  createdAt: number;
}

const DEBATE_KEY = "lentera_debate_last";

export function loadDebateSession(): DebateSession | null {
  try {
    const raw = localStorage.getItem(DEBATE_KEY);
    return raw ? (JSON.parse(raw) as DebateSession) : null;
  } catch {
    return null;
  }
}

export function saveDebateSession(session: DebateSession): void {
  localStorage.setItem(DEBATE_KEY, JSON.stringify(session));
}

export function clearDebateSession(): void {
  localStorage.removeItem(DEBATE_KEY);
}

const KEY = (characterId: string) => `lentera_chat_${characterId}`;

export function loadHistory(characterId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(KEY(characterId));
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(characterId: string, messages: ChatMessage[]): void {
  localStorage.setItem(KEY(characterId), JSON.stringify(messages));
}

export function clearHistory(characterId: string): void {
  localStorage.removeItem(KEY(characterId));
}
