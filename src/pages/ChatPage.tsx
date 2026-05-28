import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getCharacter } from "../characters";
import { sendMessage, parseGeminiError } from "../lib/gemini";
import { loadHistory, saveHistory, clearHistory, type ChatMessage } from "../lib/storage";
import { exportChatAsTxt } from "../lib/export";
import { useDarkMode } from "../lib/useDarkMode";
import ChatBubble from "../components/ChatBubble";
import SourcePanel from "../components/SourcePanel";

function makeId() {
  return Math.random().toString(36).slice(2, 9);
}

const OPENING_MESSAGES: Record<string, string> = {
  soekarno:
    "Saudara-saudaraku! Aku Soekarno, putra sang fajar. Apa yang ingin kau tanyakan padaku? Aku siap berbicara tentang perjuangan, tentang bangsa, tentang mimpi-mimpi besar yang belum selesai!",
  hatta:
    "Salam. Saya Mohammad Hatta. Silakan ajukan pertanyaanmu dengan jelas dan saya akan menjawab sebaik yang saya bisa. Diskusi yang baik dimulai dari pertanyaan yang tepat.",
  kartini:
    "Sahabatku... betapa senangnya aku bisa berbicara denganmu seperti ini. Ada begitu banyak yang ingin aku sampaikan — tentang perempuan, tentang pendidikan, tentang harapan di balik tembok-tembok gelap ini. Apa yang ingin kau ceritakan?",
  dewisartika:
    "Wilujeng sumping, anak-anakku! Saya Dewi Sartika. Saya tidak pandai berpidato panjang seperti para pemimpin besar itu, tapi saya percaya: setiap perempuan yang bisa membaca dan menulis adalah kemenangan kecil yang nyata. Ada yang ingin kau tanyakan?",
  gajahmada:
    "Siapa yang datang menghadapku? Aku Gajah Mada, Mahapatih Majapahit. Aku telah bersumpah demi persatuan Nusantara. Bicaralah — apa yang ingin kau ketahui dariku?",
  tanmalaka:
    "Hei, kawan! Tan Malaka di sini. Langsung saja — apa yang ada di pikiranmu? Aku tidak punya waktu untuk basa-basi, tapi punya banyak waktu untuk diskusi yang serius dan jujur.",
  kihajardewantara:
    "Sugeng rawuh, anakku. Aku Ki Hajar Dewantara. Duduklah — dalam tradisi kita, guru dan murid belajar bersama. Tidak ada yang lebih tahu segalanya. Apa yang ingin kita pelajari hari ini?",
};

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const character = getCharacter(id ?? "");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [showSource, setShowSource] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [apiKeyMissing, setApiKeyMissing] = useState(false);
  const { dark, toggleDark } = useDarkMode();

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load history on mount, inject opening message if empty
  useEffect(() => {
    if (!character) return;
    const stored = loadHistory(character.id);
    if (stored.length === 0) {
      const opening: ChatMessage = {
        id: makeId(),
        role: "model",
        text: OPENING_MESSAGES[character.id] ?? `Salam. Aku ${character.name}. Apa yang ingin kau tanyakan?`,
        timestamp: Date.now(),
      };
      setMessages([opening]);
      saveHistory(character.id, [opening]);
    } else {
      setMessages(stored);
    }
  }, [character?.id]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingText]);

  // Check for API key
  useEffect(() => {
    if (!import.meta.env.VITE_GEMINI_API_KEY) setApiKeyMissing(true);
  }, []);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isLoading || !character) return;

    const userMsg: ChatMessage = {
      id: makeId(),
      role: "user",
      text: input.trim(),
      timestamp: Date.now(),
    };

    const updatedWithUser = [...messages, userMsg];
    setMessages(updatedWithUser);
    setInput("");
    setIsLoading(true);
    setStreamingText("");

    try {
      let accumulated = "";
      await sendMessage(character, updatedWithUser, userMsg.text, (chunk) => {
        accumulated += chunk;
        setStreamingText(accumulated);
      });

      const modelMsg: ChatMessage = {
        id: makeId(),
        role: "model",
        text: accumulated,
        timestamp: Date.now(),
      };

      const final = [...updatedWithUser, modelMsg];
      setMessages(final);
      saveHistory(character.id, final);
    } catch (err) {
      console.error("[Lentera] Gemini error:", err);
      const errText = parseGeminiError(err);

      const errMsg: ChatMessage = {
        id: makeId(),
        role: "model",
        text: errText,
        timestamp: Date.now(),
      };
      const final = [...updatedWithUser, errMsg];
      setMessages(final);
      saveHistory(character.id, final);
    } finally {
      setIsLoading(false);
      setStreamingText("");
    }
  }, [input, isLoading, character, messages]);

  const handleExport = useCallback(() => {
    if (!character) return;
    exportChatAsTxt(character, messages);
  }, [character, messages]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    if (!character) return;
    clearHistory(character.id);
    const opening: ChatMessage = {
      id: makeId(),
      role: "model",
      text: OPENING_MESSAGES[character.id] ?? `Salam. Aku ${character.name}.`,
      timestamp: Date.now(),
    };
    setMessages([opening]);
    saveHistory(character.id, [opening]);
    setShowClearConfirm(false);
  };

  if (!character) {
    return (
      <div className="min-h-screen bg-[#f4ecd8] flex items-center justify-center">
        <div className="text-center">
          <p className="font-serif text-2xl text-[#3d2f1f]">Tokoh tidak ditemukan.</p>
          <button onClick={() => navigate("/")} className="mt-4 text-[#b8860b] underline font-sans text-sm">
            Kembali ke Galeri
          </button>
        </div>
      </div>
    );
  }

  const portrait = `/portraits/${character.id}1.jpg`;

  return (
    <div className="flex flex-col h-screen bg-[#f4ecd8] max-w-2xl mx-auto relative">
      {/* Top decorative line */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#b8860b] to-transparent z-10" />

      {/* Header */}
      <header className="flex-shrink-0 bg-[#faf6ed] border-b border-[#b8860b]/20 px-4 py-3 flex items-center gap-4 shadow-sm">
        <button
          onClick={() => navigate("/")}
          className="text-[#9c8470] hover:text-[#3d2f1f] transition-colors p-1 flex-shrink-0"
          aria-label="Kembali"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M12 4L6 10L12 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Portrait */}
        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-[#b8860b]/40 flex-shrink-0">
          <img
            src={portrait}
            alt={character.name}
            className="portrait-sepia w-full h-full object-cover object-top"
          />
        </div>

        {/* Name + title */}
        <div className="flex-1 min-w-0">
          <h1 className="font-serif text-base font-semibold text-[#3d2f1f] leading-tight truncate">
            {character.name}
          </h1>
          <p className="text-[#9c8470] text-[10px] font-sans tracking-wide truncate">
            {character.years} · {character.title}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowSource(true)}
            className="text-[#9c8470] hover:text-[#b8860b] transition-colors px-2 py-1.5 border border-transparent hover:border-[#b8860b]/30 rounded-sm"
            title="Lihat sumber sejarah"
          >
            📜
          </button>
          <button
            onClick={handleExport}
            className="text-[#9c8470] hover:text-[#b8860b] transition-colors px-2 py-1.5 border border-transparent hover:border-[#b8860b]/30 rounded-sm"
            title="Unduh transkrip percakapan"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </button>
          <button
            onClick={toggleDark}
            className="text-[#9c8470] hover:text-[#b8860b] transition-colors px-2 py-1.5 border border-transparent hover:border-[#b8860b]/30 rounded-sm"
            title={dark ? "Mode Terang" : "Mode Gelap"}
          >
            {dark ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            )}
          </button>
          <button
            onClick={() => setShowClearConfirm(true)}
            className="text-[#9c8470] hover:text-[#7a2e2e] transition-colors px-2 py-1.5 border border-transparent hover:border-[#7a2e2e]/30 rounded-sm"
            title="Hapus riwayat"
          >
            ↺
          </button>
        </div>
      </header>

      {/* API Key warning */}
      {apiKeyMissing && (
        <div className="flex-shrink-0 bg-[#7a2e2e]/10 border-b border-[#7a2e2e]/20 px-4 py-2.5 flex items-center gap-2">
          <span className="text-[#7a2e2e] text-xs">⚠</span>
          <p className="text-[#7a2e2e] text-xs font-sans">
            <strong>VITE_GEMINI_API_KEY</strong> belum diset. Buat file{" "}
            <code className="bg-[#7a2e2e]/10 px-1 rounded text-[11px]">.env</code> dari{" "}
            <code className="bg-[#7a2e2e]/10 px-1 rounded text-[11px]">.env.example</code>.
          </p>
        </div>
      )}

      {/* Messages */}
      <main className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
        {messages.map((msg) => (
          <ChatBubble
            key={msg.id}
            message={msg}
            character={character}
            onShowSource={msg.role === "model" ? () => setShowSource(true) : undefined}
          />
        ))}

        {/* Streaming bubble */}
        {isLoading && streamingText && (
          <ChatBubble
            message={{ id: "streaming", role: "model", text: streamingText, timestamp: Date.now() }}
            character={character}
            isStreaming
          />
        )}

        {/* Typing indicator (before first chunk) */}
        {isLoading && !streamingText && (
          <div className="flex gap-3 mb-4">
            <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-[#b8860b]/40 flex-shrink-0">
              <img src={`/portraits/${character.id}1.jpg`} alt="" className="portrait-sepia w-full h-full object-cover object-top" />
            </div>
            <div className="bg-[#faf6ed] border border-[#b8860b]/20 rounded-sm rounded-tl-none px-4 py-3 flex items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="w-1.5 h-1.5 bg-[#b8860b]/60 rounded-full"
                  style={{ animation: `blink 1.2s ${i * 0.2}s ease-in-out infinite` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* Suggested questions (only shown when no user messages yet) */}
      {messages.length === 1 && (
        <div className="flex-shrink-0 px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
          {getSuggestedQuestions(character.id).map((q, i) => (
            <button
              key={i}
              onClick={() => { setInput(q); textareaRef.current?.focus(); }}
              className="flex-shrink-0 px-3 py-1.5 bg-[#faf6ed] border border-[#b8860b]/25 text-[#6b5744] text-xs font-sans rounded-sm hover:border-[#b8860b]/60 hover:text-[#3d2f1f] transition-colors whitespace-nowrap"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <footer className="flex-shrink-0 bg-[#faf6ed] border-t border-[#b8860b]/20 px-4 py-3">
        <div className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Bertanya kepada ${character.name.split(" ").slice(-1)[0]}…`}
            rows={1}
            disabled={isLoading}
            className="flex-1 bg-[#f4ecd8] border border-[#b8860b]/30 rounded-sm px-3 py-2.5 font-sans text-sm text-[#3d2f1f] placeholder-[#9c8470] resize-none focus:outline-none focus:border-[#b8860b]/60 disabled:opacity-50 leading-relaxed"
            style={{ maxHeight: "120px", overflowY: "auto" }}
            onInput={(e) => {
              const t = e.target as HTMLTextAreaElement;
              t.style.height = "auto";
              t.style.height = Math.min(t.scrollHeight, 120) + "px";
            }}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="flex-shrink-0 w-10 h-10 bg-[#3d2f1f] hover:bg-[#b8860b] disabled:bg-[#9c8470]/30 text-[#f4ecd8] disabled:text-[#9c8470] rounded-sm transition-colors flex items-center justify-center"
            aria-label="Kirim"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M14 8L2 2L5 8L2 14L14 8Z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <p className="text-[#9c8470] text-[10px] font-sans mt-1.5 text-center">
          Enter untuk kirim · Shift+Enter untuk baris baru
        </p>
      </footer>

      {/* Source panel */}
      {showSource && <SourcePanel character={character} onClose={() => setShowSource(false)} />}

      {/* Clear confirm dialog */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3d2f1f]/60">
          <div className="bg-[#faf6ed] border border-[#b8860b]/40 rounded-sm p-6 max-w-xs w-full shadow-xl">
            <h3 className="font-serif text-lg text-[#3d2f1f] mb-2">Hapus riwayat?</h3>
            <p className="text-[#6b5744] text-sm font-sans mb-5">
              Semua percakapan dengan {character.name} akan dihapus permanen.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2 border border-[#b8860b]/30 text-[#6b5744] font-sans text-sm rounded-sm hover:bg-[#f4ecd8] transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleClear}
                className="flex-1 py-2 bg-[#7a2e2e] text-[#f4ecd8] font-sans text-sm rounded-sm hover:bg-[#5e2323] transition-colors"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getSuggestedQuestions(characterId: string): string[] {
  const questions: Record<string, string[]> = {
    soekarno: [
      "Apa itu Pancasila menurutmu?",
      "Bagaimana kamu bisa memerdekakan Indonesia?",
      "Apa pendapatmu tentang Amerika Serikat?",
    ],
    hatta: [
      "Kenapa koperasi penting bagimu?",
      "Apa perbedaanmu dengan Soekarno?",
      "Mengapa kamu mundur dari jabatan wakil presiden?",
    ],
    kartini: [
      "Apa arti habis gelap terbitlah terang bagimu?",
      "Bagaimana rasanya dipingit?",
      "Apa mimpimu untuk perempuan Indonesia?",
    ],
    dewisartika: [
      "Apa bedanya sekolahmu dengan sekolah Belanda?",
      "Bagaimana kamu mendirikan Sakola Istri?",
      "Apa yang kamu harapkan untuk perempuan Sunda?",
    ],
    gajahmada: [
      "Ceritakan tentang Sumpah Palapa-mu.",
      "Bagaimana cara menyatukan Nusantara?",
      "Apa yang kamu rasakan saat pertempuran terbesar?",
    ],
    tanmalaka: [
      "Apa itu Madilog?",
      "Mengapa kamu menolak kemerdekaan yang ditawarkan Belanda?",
      "Apa perbedaanmu dengan Soekarno dan Hatta?",
    ],
    kihajardewantara: [
      "Apa makna 'Tut Wuri Handayani'?",
      "Mengapa kamu mendirikan Taman Siswa?",
      "Apa bedanya pendidikan ki dengan pendidikan kolonial?",
    ],
  };
  return questions[characterId] ?? [];
}
