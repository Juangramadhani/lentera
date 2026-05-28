import type { ChatMessage, DebateSession } from "./storage";
import type { Character } from "../characters";

export function exportChatAsTxt(character: Character, messages: ChatMessage[]): void {
  const date = new Date().toLocaleDateString("id-ID", { dateStyle: "long" });
  const lines = [
    "LENTERA — Bicara dengan Sejarah",
    `Percakapan dengan ${character.name}`,
    `${character.title} (${character.years})`,
    `Diekspor: ${date}`,
    "═".repeat(52),
    "",
    ...messages.flatMap((msg) => {
      const time = new Date(msg.timestamp).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const speaker = msg.role === "user" ? "Kamu" : character.name;
      return [`[${time}] ${speaker}:`, msg.text, ""];
    }),
    "─".repeat(52),
    "Dibuat di Lentera — Bicara dengan Sejarah",
  ];
  download(lines.join("\n"), `lentera-chat-${character.id}.txt`);
}

export function exportDebateAsTxt(
  session: DebateSession,
  char1: Character,
  char2: Character
): void {
  const date = new Date().toLocaleDateString("id-ID", { dateStyle: "long" });
  const lines = [
    "LENTERA — Bicara dengan Sejarah",
    `Transkrip Debat: ${char1.name} vs ${char2.name}`,
    `Topik: "${session.topic}"`,
    `Diekspor: ${date}`,
    "═".repeat(52),
    "",
    ...session.turns.flatMap((turn) => {
      const header =
        turn.turnType === "moderator"
          ? "[ MODERATOR ]"
          : `[ ${turn.speakerName.toUpperCase()} — ${turn.turnType.toUpperCase()} · Ronde ${turn.round} ]`;
      return [header, turn.text, "", "─".repeat(44), ""];
    }),
    "Dibuat di Lentera — Bicara dengan Sejarah",
  ];
  download(lines.join("\n"), `lentera-debat-${char1.id}-vs-${char2.id}.txt`);
}

export async function copyDebateToClipboard(
  session: DebateSession,
  char1: Character,
  char2: Character
): Promise<void> {
  const date = new Date().toLocaleDateString("id-ID", { dateStyle: "long" });
  const lines = [
    `🏮 LENTERA — Debat: ${char1.name} vs ${char2.name}`,
    `📜 Topik: "${session.topic}"`,
    `📅 ${date}`,
    "",
    ...session.turns.flatMap((turn) => {
      if (turn.turnType === "moderator") {
        return [`🎙️ Moderator: ${turn.text}`, ""];
      }
      return [
        `${turn.speakerName.toUpperCase()} (${turn.turnType}, Ronde ${turn.round}):`,
        turn.text,
        "",
      ];
    }),
    "— Dibuat di Lentera: Bicara dengan Sejarah",
  ];
  await navigator.clipboard.writeText(lines.join("\n"));
}

function download(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
