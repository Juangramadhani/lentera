import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ChatMessage, DebateTurn, TurnType } from "./storage";
import type { Character } from "../characters";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string;

export function parseGeminiError(error: unknown): string {
  if (!(error instanceof Error)) return "Terjadi kesalahan. Silakan coba lagi.";
  const lower = error.message.toLowerCase();
  if (lower.includes("api_key_invalid") || lower.includes("api key not valid") || lower.includes("invalid api key")) {
    return "API Key tidak valid. Periksa VITE_GEMINI_API_KEY di file .env kamu.";
  }
  if (lower.includes("resource_exhausted") || lower.includes("quota")) {
    return "Kuota API habis. Coba lagi besok atau gunakan API key lain.";
  }
  if (lower.includes("failed to fetch") || lower.includes("networkerror") || lower.includes("network error")) {
    return "Gagal terhubung ke server. Periksa koneksi internetmu.";
  }
  if (lower.includes("safety") || lower.includes("blocked") || lower.includes("harm")) {
    return "Respons diblokir filter keamanan AI. Coba ubah pertanyaanmu.";
  }
  if (lower.includes("permission_denied") || lower.includes("403")) {
    return "Akses ditolak. API Key tidak punya izin untuk menggunakan Gemini API.";
  }
  if (lower.includes("not found") || lower.includes("404")) {
    return "Model AI tidak ditemukan. Periksa konfigurasi API.";
  }
  return error.message;
}

export function getRetryDelaySecs(error: unknown): number | null {
  if (!(error instanceof Error)) return null;
  const match = error.message.match(/retry in (\d+(?:\.\d+)?)s/i);
  return match ? Math.ceil(parseFloat(match[1])) : null;
}

function getClient() {
  if (!API_KEY) throw new Error("VITE_GEMINI_API_KEY tidak ditemukan di .env");
  return new GoogleGenerativeAI(API_KEY);
}

export async function sendMessage(
  character: Character,
  history: ChatMessage[],
  userMessage: string,
  onChunk: (text: string) => void
): Promise<string> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: character.systemPrompt,
  });

  // Convert our history format → Gemini format.
  // Exclude the latest user message (sent separately via sendMessageStream).
  // Also skip any leading model messages (e.g. synthetic opening greeting)
  // because Gemini requires history to start with a user turn.
  const rawHistory = history.slice(0, -1);
  const firstUserIdx = rawHistory.findIndex((m) => m.role === "user");
  const geminiHistory = (firstUserIdx === -1 ? [] : rawHistory.slice(firstUserIdx)).map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const chat = model.startChat({
    history: geminiHistory,
    generationConfig: {
      temperature: 0.85,
      maxOutputTokens: 1024,
    },
  });

  const result = await chat.sendMessageStream(userMessage);

  let fullText = "";
  for await (const chunk of result.stream) {
    const piece = chunk.text();
    fullText += piece;
    onChunk(piece);
  }

  return fullText;
}

const TURN_INSTRUCTIONS: Record<TurnType, (opponentName: string, topic: string) => string> = {
  pembuka: (_, topic) =>
    `Topik debat: "${topic}". Sampaikan PERNYATAAN PEMBUKA yang kuat — jelaskan posisimu, argumen utama, dan apa yang akan kamu perjuangkan. Gunakan gaya bicaramu yang khas. 2-3 paragraf, padat dan bertenaga.`,
  respons: (opponentName, topic) =>
    `Topik debat: "${topic}". ${opponentName} baru saja menyampaikan argumen pembukanya. Berikan RESPONS yang tajam — tanggapi argumen mereka secara langsung, lalu kemukakan sudut pandangmu sendiri. 2-3 paragraf.`,
  balasan: (opponentName, topic) =>
    `Topik debat: "${topic}". Berikan BALASAN terhadap argumen terakhir ${opponentName}. Perkuat posisimu, kritik kelemahan argumen lawan, tambahkan perspektif baru. 2-3 paragraf.`,
  penutup: (opponentName, topic) =>
    `Topik debat: "${topic}". Ini PERNYATAAN PENUTUPMU. Ringkaskan argumenmu, bantah kelemahan argumen ${opponentName} satu kali lagi, dan akhiri dengan kalimat yang berkesan dan kuat. Ini kata-kata terakhirmu dalam debat ini. 2-3 paragraf.`,
  moderator: () => "",
};

export async function generateDebateTurn(
  speaker: Character,
  opponent: Character,
  topic: string,
  previousTurns: DebateTurn[],
  turnType: TurnType,
  onChunk: (text: string) => void
): Promise<string> {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: speaker.systemPrompt,
  });

  const historyText = previousTurns
    .map((t) =>
      t.turnType === "moderator"
        ? `[Moderator]: ${t.text}`
        : `${t.speakerName} (${t.turnType}): ${t.text}`
    )
    .join("\n\n---\n\n");

  const instruction = TURN_INSTRUCTIONS[turnType](opponent.name, topic);
  const prompt = previousTurns.length > 0
    ? `${instruction}\n\nRIWAYAT DEBAT SEJAUH INI:\n\n${historyText}`
    : instruction;

  const result = await model.generateContentStream(prompt);

  let fullText = "";
  for await (const chunk of result.stream) {
    const piece = chunk.text();
    fullText += piece;
    onChunk(piece);
  }

  return fullText;
}
