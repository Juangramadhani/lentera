import type { ChatMessage } from "../lib/storage";
import type { Character } from "../characters";

interface Props {
  message: ChatMessage;
  character: Character;
  onShowSource?: () => void;
  isStreaming?: boolean;
}

export default function ChatBubble({ message, character, onShowSource, isStreaming }: Props) {
  const isUser = message.role === "user";
  const portrait = `/portraits/${character.id}1.jpg`;

  if (isUser) {
    return (
      <div className="flex justify-end gap-3 mb-4">
        <div className="max-w-[75%]">
          <div className="bg-[#3d2f1f] text-[#f4ecd8] rounded-sm rounded-tr-none px-4 py-3 font-sans text-sm leading-relaxed">
            {message.text}
          </div>
          <p className="text-right text-[#9c8470] text-[10px] font-sans mt-1 pr-1">
            {new Date(message.timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        {/* User avatar */}
        <div className="w-8 h-8 rounded-full bg-[#b8860b]/20 border border-[#b8860b]/30 flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-[#b8860b] text-xs font-serif">Anda</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 mb-5">
      {/* Character portrait */}
      <div className="flex-shrink-0 mt-0.5">
        <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#b8860b]/40 stamp-border">
          <img
            src={portrait}
            alt={character.name}
            className="portrait-sepia w-full h-full object-cover object-top"
          />
        </div>
      </div>

      <div className="max-w-[80%] flex flex-col gap-1">
        {/* Name label */}
        <span className="text-[#b8860b] text-[10px] font-sans tracking-widest uppercase pl-1">
          {character.name.split(" ").slice(-1)[0]}
        </span>

        {/* Bubble */}
        <div className="relative bg-[#faf6ed] border border-[#b8860b]/20 rounded-sm rounded-tl-none px-4 py-3 shadow-sm">
          {/* Decorative left bar */}
          <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-[#b8860b]/30 rounded-full" />

          <p className="font-display text-[#3d2f1f] text-sm leading-relaxed whitespace-pre-wrap pl-2">
            {message.text}
            {isStreaming && (
              <span className="inline-block w-0.5 h-4 bg-[#b8860b] ml-0.5 cursor-blink align-middle" />
            )}
          </p>
        </div>

        {/* Footer: timestamp + source button */}
        <div className="flex items-center gap-3 pl-1">
          <span className="text-[#9c8470] text-[10px] font-sans">
            {new Date(message.timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
          </span>
          {!isStreaming && onShowSource && (
            <button
              onClick={onShowSource}
              className="flex items-center gap-1 text-[#b8860b]/70 hover:text-[#b8860b] text-[10px] font-sans tracking-wider uppercase transition-colors"
            >
              <span>📜</span>
              <span>Sumber</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
