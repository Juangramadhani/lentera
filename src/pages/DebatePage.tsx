import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { characters, getCharacter, type Character } from "../characters";
import { generateDebateTurn, getRetryDelaySecs, parseGeminiError } from "../lib/gemini";
import { exportDebateAsTxt, copyDebateToClipboard } from "../lib/export";
import { useDarkMode } from "../lib/useDarkMode";
import {
  saveDebateSession,
  clearDebateSession,
  type DebateTurn,
  type TurnType,
  type DebateSession,
} from "../lib/storage";

const MAX_ROUNDS = 6;

const TOPIC_SUGGESTIONS: Record<string, string[]> = {
  "soekarno-hatta": [
    "Demokrasi terpimpin vs demokrasi liberal — mana yang lebih baik untuk Indonesia?",
    "Apakah kepentingan nasional harus didahulukan dari hak individu?",
    "Haruskah Indonesia berpihak pada Blok Barat atau Blok Timur?",
  ],
  "soekarno-kartini": [
    "Apa yang harus jadi prioritas pertama bangsa merdeka: persatuan atau kesetaraan?",
    "Apakah revolusi bisa berhasil tanpa emansipasi perempuan?",
    "Mana lebih penting: kemerdekaan politik atau kebebasan individual?",
  ],
  "soekarno-tanmalaka": [
    "Apakah kemerdekaan 1945 sudah benar-benar merdeka atau masih setengah jalan?",
    "Siapa yang lebih layak memimpin revolusi: nasionalis atau komunis?",
    "Haruskah Indonesia berkompromi dengan modal asing untuk membangun ekonomi?",
  ],
  "soekarno-gajahmada": [
    "Apa arti persatuan Nusantara bagi bangsa Indonesia?",
    "Cara mana yang lebih efektif: perang atau diplomasi untuk menyatukan bangsa?",
    "Apakah pemimpin harus bersumpah pengorbanan seperti Sumpah Palapa?",
  ],
  "soekarno-kihajardewantara": [
    "Haruskah pendidikan nasional berbasis budaya lokal atau mengikuti standar Barat?",
    "Mana yang lebih mendesak: revolusi politik atau revolusi pendidikan?",
    "Apakah semboyan 'Tut Wuri Handayani' cukup untuk memimpin bangsa merdeka?",
  ],
  "hatta-kartini": [
    "Apakah pendidikan Barat lebih baik dari pendidikan tradisional?",
    "Haruskah perempuan aktif dalam politik untuk membangun bangsa?",
    "Koperasi atau emansipasi — mana fondasi bangsa yang lebih mendesak?",
  ],
  "hatta-tanmalaka": [
    "Apakah ekonomi koperasi atau ekonomi Marxis yang lebih cocok untuk Indonesia?",
    "Haruskah Indonesia menerima investasi asing setelah merdeka?",
    "Mana yang lebih penting: kemerdekaan ekonomi atau kemerdekaan politik?",
  ],
  "hatta-kihajardewantara": [
    "Apa fondasi utama bangsa yang baru merdeka: ekonomi atau pendidikan?",
    "Haruskah sistem pendidikan Indonesia mengikuti model Belanda atau model Taman Siswa?",
    "Apakah integritas pemimpin lebih penting dari visi besar?",
  ],
  "kartini-dewisartika": [
    "Mana lebih efektif memperjuangkan hak perempuan: lewat tulisan atau lewat tindakan nyata?",
    "Apakah perempuan bangsawan dan rakyat biasa punya tantangan yang sama?",
    "Pendidikan perempuan harus fokus pada apa: keterampilan praktis atau pemikiran kritis?",
  ],
  "tanmalaka-gajahmada": [
    "Apa persamaan dan perbedaan perjuangan menyatukan Nusantara di zaman Majapahit dan era revolusi?",
    "Haruskah pemimpin bangsa bersedia mengorbankan segalanya seperti Sumpah Palapa?",
    "Mana yang lebih kuat: kekuatan militer atau kekuatan ideologi?",
  ],
  "tanmalaka-kihajardewantara": [
    "Apakah pendidikan atau revolusi yang lebih dulu harus dijalankan untuk membebaskan rakyat?",
    "Haruskah guru dan aktivis revolusioner bergabung atau tetap terpisah?",
    "Mana yang lebih ampuh mengubah dunia: pena atau senjata?",
  ],
  "gajahmada-kihajardewantara": [
    "Apa yang lebih penting untuk bangsa: kekuatan militer atau kekuatan pendidikan?",
    "Bagaimana cara mewarisi semangat persatuan Nusantara kepada generasi baru?",
    "Apakah pemimpin sejati harus lebih ditakuti atau lebih dicintai?",
  ],
  default: [
    "Apa arti kemerdekaan sejati bagi rakyat Indonesia?",
    "Haruskah Indonesia mengikuti model Barat atau menciptakan jalannya sendiri?",
    "Apakah generasi muda sudah cukup menghargai perjuangan bangsa?",
  ],
};

function getTurnType(round: number, totalRounds: number): TurnType {
  if (round === 1) return "pembuka";
  if (round === totalRounds) return "penutup";
  if (round === 2) return "respons";
  return "balasan";
}

function getSpeakerIndex(round: number): 0 | 1 {
  return round % 2 === 1 ? 0 : 1;
}

function getTopicSuggestions(id1: string, id2: string): string[] {
  const key1 = `${id1}-${id2}`;
  const key2 = `${id2}-${id1}`;
  return TOPIC_SUGGESTIONS[key1] ?? TOPIC_SUGGESTIONS[key2] ?? TOPIC_SUGGESTIONS.default;
}

function makeId() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── Sub-components ───────────────────────────────────────────────

function CharacterSelector({
  label,
  selected,
  exclude,
  onSelect,
}: {
  label: string;
  selected: string | null;
  exclude: string | null;
  onSelect: (id: string) => void;
}) {
  const selectedChar = selected ? getCharacter(selected) : null;

  return (
    <div className="flex-1 min-w-0">
      <p className="text-[#b8860b] text-[10px] tracking-widest uppercase font-sans mb-2 text-center">
        {label}
      </p>
      {selectedChar ? (
        <button
          onClick={() => onSelect("")}
          className="w-full bg-[#faf6ed] border-2 border-[#b8860b]/50 rounded-sm p-3 flex items-center gap-3 hover:border-[#b8860b] transition-colors group"
        >
          <img
            src={`/portraits/${selectedChar.id}1.jpg`}
            alt={selectedChar.name}
            className="portrait-sepia w-12 h-12 rounded-full object-cover object-top border-2 border-[#b8860b]/30 flex-shrink-0"
          />
          <div className="text-left min-w-0">
            <p className="font-serif text-sm font-semibold text-[#3d2f1f] truncate">{selectedChar.name}</p>
            <p className="text-[#9c8470] text-[10px] font-sans">Klik untuk ganti</p>
          </div>
        </button>
      ) : (
        <div className="space-y-2">
          {characters
            .filter((c) => c.id !== exclude)
            .map((c) => (
              <button
                key={c.id}
                onClick={() => onSelect(c.id)}
                className="w-full bg-[#faf6ed] border border-[#b8860b]/25 rounded-sm p-2.5 flex items-center gap-2.5 hover:border-[#b8860b]/60 hover:bg-[#f4ecd8] transition-colors text-left"
              >
                <img
                  src={`/portraits/${c.id}1.jpg`}
                  alt={c.name}
                  className="portrait-sepia w-9 h-9 rounded-full object-cover object-top border border-[#b8860b]/25 flex-shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-serif text-sm text-[#3d2f1f] truncate">{c.name}</p>
                  <p className="text-[#9c8470] text-[10px] font-sans truncate">{c.years}</p>
                </div>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function SpeechBlock({
  turn,
  char1: c1,
  char2: c2,
  isStreaming,
  streamingText,
}: {
  turn: DebateTurn;
  char1: Character;
  char2: Character;
  isStreaming?: boolean;
  streamingText?: string;
}) {
  const isChar1 = turn.speakerId === c1.id;
  const isModerator = turn.turnType === "moderator";
  const char = isChar1 ? c1 : c2;
  const accentColor = isChar1 ? c1.accentColor : c2.accentColor;
  const portrait = `/portraits/${char.id}1.jpg`;
  const displayText = isStreaming ? streamingText ?? "" : turn.text;

  const TURN_LABEL: Record<TurnType, string> = {
    pembuka: "Pembuka",
    respons: "Respons",
    balasan: "Balasan",
    penutup: "Penutup",
    moderator: "Moderator",
  };

  if (isModerator) {
    return (
      <div className="flex items-start gap-3 py-4 px-2 border-y border-[#b8860b]/10">
        <div className="flex-1 text-center">
          <p className="text-[#9c8470] text-[10px] tracking-widest uppercase font-sans mb-1">Interupsi Moderator</p>
          <p className="font-display italic text-[#6b5744] text-sm">{displayText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in-up opacity-0" style={{ animationDelay: "0.05s" }}>
      {/* Speaker header */}
      <div
        className={`flex items-center gap-3 mb-3 ${isChar1 ? "" : "flex-row-reverse"}`}
      >
        <img
          src={portrait}
          alt={char.name}
          className="portrait-sepia w-10 h-10 rounded-full object-cover object-top border-2 flex-shrink-0"
          style={{ borderColor: accentColor + "60" }}
        />
        <div className={isChar1 ? "text-left" : "text-right"}>
          <p className="font-serif text-sm font-semibold text-[#3d2f1f]">{char.name}</p>
          <p className="text-[10px] font-sans tracking-widest uppercase" style={{ color: accentColor }}>
            {TURN_LABEL[turn.turnType]} · Ronde {turn.round}
          </p>
        </div>
      </div>

      {/* Speech bubble */}
      <div
        className="bg-[#faf6ed] rounded-sm p-5 shadow-sm relative"
        style={{
          borderLeft: isChar1 ? `3px solid ${accentColor}` : "none",
          borderRight: !isChar1 ? `3px solid ${accentColor}` : "none",
        }}
      >
        <span
          className="absolute top-3 font-serif text-4xl leading-none opacity-20"
          style={{ color: accentColor, [isChar1 ? "left" : "right"]: "12px" }}
        >
          "
        </span>
        <p className="font-display italic text-[#3d2f1f] text-base leading-relaxed whitespace-pre-wrap pl-4">
          {displayText}
          {isStreaming && (
            <span className="inline-block w-0.5 h-4 bg-[#b8860b] ml-0.5 cursor-blink align-middle" />
          )}
        </p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────

type Phase = "setup" | "generating" | "between" | "moderator-input" | "done";

export default function DebatePage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("setup");
  const [char1Id, setChar1Id] = useState<string | null>(null);
  const [char2Id, setChar2Id] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [turns, setTurns] = useState<DebateTurn[]>([]);
  const [currentRound, setCurrentRound] = useState(0);
  const [streamingText, setStreamingText] = useState("");
  const [moderatorInput, setModeratorInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [retryCountdown, setRetryCountdown] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const { dark, toggleDark } = useDarkMode();

  const bottomRef = useRef<HTMLDivElement>(null);
  const retryFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, streamingText, phase]);

  // Countdown timer for rate-limit auto-retry
  useEffect(() => {
    if (retryCountdown === null) return;
    if (retryCountdown <= 0) {
      setRetryCountdown(null);
      setError(null);
      retryFnRef.current?.();
      return;
    }
    const t = setTimeout(() => setRetryCountdown((c) => (c ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [retryCountdown]);

  const char1 = char1Id ? getCharacter(char1Id) : null;
  const char2 = char2Id ? getCharacter(char2Id) : null;

  const topicSuggestions =
    char1Id && char2Id ? getTopicSuggestions(char1Id, char2Id) : TOPIC_SUGGESTIONS.default;

  const runTurn = useCallback(
    async (round: number, existingTurns: DebateTurn[], modNote?: string) => {
      if (!char1 || !char2) return;

      const speakers = [char1, char2];
      const speakerIdx = getSpeakerIndex(round);
      const speaker = speakers[speakerIdx];
      const opponent = speakers[1 - speakerIdx];
      const turnType = getTurnType(round, MAX_ROUNDS);

      const allTurns = modNote
        ? [
            ...existingTurns,
            {
              id: makeId(),
              speakerId: "moderator",
              speakerName: "Moderator",
              text: modNote,
              timestamp: Date.now(),
              turnType: "moderator" as TurnType,
              round,
            },
          ]
        : existingTurns;

      setTurns(allTurns);
      setPhase("generating");
      setStreamingText("");
      setError(null);

      try {
        let accumulated = "";
        await generateDebateTurn(speaker, opponent, topic, allTurns, turnType, (chunk) => {
          accumulated += chunk;
          setStreamingText(accumulated);
        });

        const newTurn: DebateTurn = {
          id: makeId(),
          speakerId: speaker.id,
          speakerName: speaker.name,
          text: accumulated,
          timestamp: Date.now(),
          turnType,
          round,
        };

        const finalTurns = [...allTurns, newTurn];
        setTurns(finalTurns);
        setStreamingText("");

        const session = {
          char1Id: char1.id,
          char2Id: char2.id,
          topic,
          turns: finalTurns,
          createdAt: Date.now(),
        };
        saveDebateSession(session);

        if (round >= MAX_ROUNDS) {
          setPhase("done");
        } else {
          setCurrentRound(round);
          setPhase("between");
        }
      } catch (err) {
        setStreamingText("");
        const delaySecs = getRetryDelaySecs(err);
        if (delaySecs !== null) {
          setError(null);
          setPhase("between");
          retryFnRef.current = () => runTurn(round, existingTurns, modNote);
          setRetryCountdown(delaySecs);
        } else {
          setError(parseGeminiError(err));
          setPhase("between");
        }
      }
    },
    [char1, char2, topic]
  );

  const handleStart = () => {
    if (!char1 || !char2 || !topic.trim()) return;
    clearDebateSession();
    setTurns([]);
    setCurrentRound(1);
    runTurn(1, []);
  };

  const handleContinue = () => {
    const nextRound = currentRound + 1;
    setCurrentRound(nextRound);
    runTurn(nextRound, turns);
  };

  const handleModeratorSubmit = () => {
    if (!moderatorInput.trim()) return;
    const nextRound = currentRound + 1;
    setCurrentRound(nextRound);
    setModeratorInput("");
    runTurn(nextRound, turns, moderatorInput.trim());
  };

  const makeSession = (): DebateSession => ({
    char1Id: char1?.id ?? "",
    char2Id: char2?.id ?? "",
    topic,
    turns,
    createdAt: Date.now(),
  });

  const handleExportDebate = () => {
    if (!char1 || !char2) return;
    exportDebateAsTxt(makeSession(), char1, char2);
  };

  const handleCopyDebate = async () => {
    if (!char1 || !char2) return;
    await copyDebateToClipboard(makeSession(), char1, char2);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleReset = () => {
    clearDebateSession();
    setPhase("setup");
    setTurns([]);
    setCurrentRound(0);
    setChar1Id(null);
    setChar2Id(null);
    setTopic("");
    setError(null);
  };

  // ── SETUP SCREEN ──────────────────────────────────────────────
  if (phase === "setup") {
    const canStart = !!char1 && !!char2 && topic.trim().length > 0;

    return (
      <div className="min-h-screen bg-[#f4ecd8]">
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#b8860b] to-transparent" />

        {/* Header */}
        <div className="bg-[#3d2f1f] text-center py-10 px-6 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: "repeating-linear-gradient(45deg, #b8860b 0, #b8860b 1px, transparent 0, transparent 50%)",
              backgroundSize: "10px 10px",
            }}
          />
          <div className="relative z-10">
            <button
              onClick={() => navigate("/")}
              className="absolute left-4 top-4 text-[#9c8470] hover:text-[#f4ecd8] transition-colors"
            >
              ← Galeri
            </button>
            <button
              onClick={toggleDark}
              className="absolute right-4 top-4 text-[#9c8470] hover:text-[#f4ecd8] transition-colors"
              title={dark ? "Mode Terang" : "Mode Gelap"}
            >
              {dark ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>
            <p className="text-[#b8860b] text-[10px] tracking-widest uppercase font-sans mb-2">
              Lentera · Fitur Spesial
            </p>
            <h1 className="font-serif text-4xl md:text-5xl text-[#f4ecd8] font-bold">
              Mode Debat
            </h1>
            <p className="font-display italic text-[#9c8470] mt-2 text-base">
              Dua tokoh, satu topik, perdebatan abadi.
            </p>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-6 py-8 space-y-8">
          {/* Step 1: Character selection */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-6 h-6 rounded-full bg-[#b8860b] text-[#f4ecd8] text-xs font-sans flex items-center justify-center flex-shrink-0">
                1
              </span>
              <h2 className="font-serif text-lg text-[#3d2f1f]">Pilih dua tokoh yang akan berdebat</h2>
            </div>
            <div className="flex gap-4 items-start">
              <CharacterSelector
                label="Tokoh Pertama"
                selected={char1Id}
                exclude={char2Id}
                onSelect={(id) => setChar1Id(id || null)}
              />
              {/* VS */}
              <div className="flex-shrink-0 mt-8 flex flex-col items-center gap-1">
                <div className="w-px h-6 bg-[#b8860b]/30" />
                <span className="font-serif text-[#b8860b] font-bold text-lg">vs</span>
                <div className="w-px h-6 bg-[#b8860b]/30" />
              </div>
              <CharacterSelector
                label="Tokoh Kedua"
                selected={char2Id}
                exclude={char1Id}
                onSelect={(id) => setChar2Id(id || null)}
              />
            </div>
          </div>

          {/* Step 2: Topic */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <span className="w-6 h-6 rounded-full bg-[#b8860b] text-[#f4ecd8] text-xs font-sans flex items-center justify-center flex-shrink-0">
                2
              </span>
              <h2 className="font-serif text-lg text-[#3d2f1f]">Tentukan topik perdebatan</h2>
            </div>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Contoh: Apakah Indonesia harus mengikuti model ekonomi Barat?"
              rows={3}
              className="w-full bg-[#faf6ed] border border-[#b8860b]/30 rounded-sm px-4 py-3 font-sans text-sm text-[#3d2f1f] placeholder-[#9c8470] resize-none focus:outline-none focus:border-[#b8860b]/70 leading-relaxed"
            />
            {/* Suggestions */}
            <div className="mt-2 space-y-1.5">
              <p className="text-[#9c8470] text-[10px] font-sans tracking-wider uppercase">
                Saran topik {char1 && char2 ? `— ${char1.name.split(" ").slice(-1)[0]} vs ${char2.name.split(" ").slice(-1)[0]}` : ""}
              </p>
              {topicSuggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => setTopic(s)}
                  className="block w-full text-left px-3 py-2 bg-[#faf6ed] border border-[#b8860b]/20 text-[#6b5744] text-xs font-sans hover:border-[#b8860b]/50 hover:text-[#3d2f1f] transition-colors rounded-sm"
                >
                  "{s}"
                </button>
              ))}
            </div>
          </div>

          {/* Start button */}
          <button
            onClick={handleStart}
            disabled={!canStart}
            className="w-full py-4 bg-[#3d2f1f] disabled:bg-[#9c8470]/30 text-[#f4ecd8] disabled:text-[#9c8470] font-serif text-lg tracking-wide hover:bg-[#b8860b] transition-colors rounded-sm"
          >
            {canStart ? "Mulai Debat →" : "Pilih dua tokoh dan masukkan topik"}
          </button>
        </div>
      </div>
    );
  }

  // ── DEBATE ARENA ──────────────────────────────────────────────
  if (!char1 || !char2) return null;

  const isLastRound = currentRound >= MAX_ROUNDS;
  const nextSpeakerIdx = getSpeakerIndex(currentRound + 1);
  const nextSpeaker = nextSpeakerIdx === 0 ? char1 : char2;

  return (
    <div className="flex flex-col min-h-screen bg-[#f4ecd8] max-w-2xl mx-auto">
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 max-w-2xl mx-auto h-0.5 bg-gradient-to-r from-transparent via-[#b8860b] to-transparent" />

      {/* Header */}
      <header className="flex-shrink-0 bg-[#3d2f1f] px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={handleReset}
            className="text-[#9c8470] hover:text-[#f4ecd8] transition-colors text-sm font-sans flex-shrink-0"
          >
            ← Ulang
          </button>
          <div className="flex-1 flex items-center justify-center gap-3 min-w-0">
            {/* Char 1 */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <img
                src={`/portraits/${char1.id}1.jpg`}
                alt={char1.name}
                className="portrait-sepia w-7 h-7 rounded-full object-cover object-top border border-[#b8860b]/40"
              />
              <span className="text-[#e8d9b8] text-xs font-serif hidden sm:block">
                {char1.name.split(" ").slice(-1)[0]}
              </span>
            </div>
            <span className="text-[#b8860b] font-serif text-sm font-bold">vs</span>
            {/* Char 2 */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-[#e8d9b8] text-xs font-serif hidden sm:block">
                {char2.name.split(" ").slice(-1)[0]}
              </span>
              <img
                src={`/portraits/${char2.id}1.jpg`}
                alt={char2.name}
                className="portrait-sepia w-7 h-7 rounded-full object-cover object-top border border-[#b8860b]/40"
              />
            </div>
          </div>
          {/* Round counter + dark toggle */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-[#9c8470] text-[10px] font-sans tracking-wider">
              {phase === "done" ? "Selesai" : `Ronde ${currentRound}/${MAX_ROUNDS}`}
            </span>
            <button
              onClick={toggleDark}
              className="text-[#9c8470] hover:text-[#e8d9b8] transition-colors"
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
          </div>
        </div>
        {/* Topic */}
        <p className="text-[#b8860b]/70 text-[10px] font-sans text-center mt-1.5 truncate px-2">
          "{topic}"
        </p>
      </header>

      {/* Transcript */}
      <main className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {turns.map((turn) => (
          <SpeechBlock key={turn.id} turn={turn} char1={char1} char2={char2} />
        ))}

        {/* Streaming turn */}
        {phase === "generating" && streamingText && (
          <SpeechBlock
            turn={{
              id: "streaming",
              speakerId: getSpeakerIndex(currentRound) === 0 ? char1.id : char2.id,
              speakerName: getSpeakerIndex(currentRound) === 0 ? char1.name : char2.name,
              text: streamingText,
              timestamp: Date.now(),
              turnType: getTurnType(currentRound, MAX_ROUNDS),
              round: currentRound,
            }}
            char1={char1}
            char2={char2}
            isStreaming
            streamingText={streamingText}
          />
        )}

        {/* Typing indicator */}
        {phase === "generating" && !streamingText && (
          <div className="flex items-center justify-center gap-2 py-4">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-[#b8860b]/30">
              <img
                src={`/portraits/${(getSpeakerIndex(currentRound) === 0 ? char1 : char2).id}1.jpg`}
                alt=""
                className="portrait-sepia w-full h-full object-cover object-top"
              />
            </div>
            <div className="flex gap-1">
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

        {/* Rate-limit countdown */}
        {retryCountdown !== null && (
          <div className="bg-[#faf6ed] border border-[#b8860b]/30 rounded-sm px-4 py-3 text-center">
            <p className="text-[#6b5744] text-xs font-sans">
              Batas permintaan API tercapai. Mencoba ulang otomatis dalam...
            </p>
            <p className="font-serif text-3xl text-[#b8860b] mt-1">{retryCountdown}s</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-[#7a2e2e]/10 border border-[#7a2e2e]/20 rounded-sm px-4 py-3">
            <p className="text-[#7a2e2e] text-xs font-sans">{error}</p>
            <button onClick={handleContinue} className="mt-2 text-[#b8860b] text-xs underline">
              Coba lagi
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* Controls */}
      {phase === "between" && (
        <footer className="flex-shrink-0 bg-[#faf6ed] border-t border-[#b8860b]/20 px-4 py-4 space-y-3">
          {/* Moderator input (toggleable) */}
          <div>
            <button
              onClick={() =>
                setPhase((p) => (p === "moderator-input" ? "between" : "moderator-input"))
              }
              className="text-[#9c8470] hover:text-[#b8860b] text-xs font-sans transition-colors flex items-center gap-1.5"
            >
              <span>📢</span>
              <span>Interupsi sebagai Moderator</span>
            </button>
          </div>

          {!isLastRound ? (
            <button
              onClick={handleContinue}
              className="w-full py-3 bg-[#3d2f1f] hover:bg-[#b8860b] text-[#f4ecd8] font-serif text-sm tracking-wide transition-colors rounded-sm"
            >
              Giliran {nextSpeaker.name.split(" ").slice(-1)[0]} →
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-center text-[#b8860b] text-xs font-sans tracking-widest uppercase">
                ✦ Debat Selesai ✦
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPhase("done")}
                  className="flex-1 py-2.5 bg-[#3d2f1f] text-[#f4ecd8] font-sans text-sm hover:bg-[#b8860b] transition-colors rounded-sm"
                >
                  Lihat Ringkasan
                </button>
                <button
                  onClick={handleContinue}
                  className="flex-1 py-2.5 border border-[#b8860b]/40 text-[#6b5744] font-sans text-sm hover:border-[#b8860b] transition-colors rounded-sm"
                >
                  Tambah 2 Ronde
                </button>
              </div>
            </div>
          )}
        </footer>
      )}

      {/* Moderator input panel */}
      {phase === "moderator-input" && (
        <footer className="flex-shrink-0 bg-[#faf6ed] border-t border-[#b8860b]/20 px-4 py-4 space-y-3">
          <p className="text-[#9c8470] text-xs font-sans">
            Sampaikan pertanyaan atau arahan sebagai moderator:
          </p>
          <textarea
            value={moderatorInput}
            onChange={(e) => setModeratorInput(e.target.value)}
            placeholder="Contoh: Bagaimana menurut Anda tentang peran perempuan dalam revolusi?"
            rows={2}
            autoFocus
            className="w-full bg-[#f4ecd8] border border-[#b8860b]/30 rounded-sm px-3 py-2 font-sans text-sm text-[#3d2f1f] placeholder-[#9c8470] resize-none focus:outline-none focus:border-[#b8860b]/60"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setPhase("between")}
              className="flex-1 py-2 border border-[#b8860b]/30 text-[#6b5744] font-sans text-sm rounded-sm hover:bg-[#f4ecd8]"
            >
              Batal
            </button>
            <button
              onClick={handleModeratorSubmit}
              disabled={!moderatorInput.trim()}
              className="flex-1 py-2 bg-[#3d2f1f] disabled:bg-[#9c8470]/30 text-[#f4ecd8] disabled:text-[#9c8470] font-sans text-sm rounded-sm hover:bg-[#b8860b] transition-colors"
            >
              Kirim & Lanjut →
            </button>
          </div>
        </footer>
      )}

      {/* Done summary */}
      {phase === "done" && (
        <footer className="flex-shrink-0 bg-[#3d2f1f] px-4 py-5 text-center space-y-3">
          <p className="text-[#b8860b] text-xs tracking-widest uppercase font-sans">✦ Debat Selesai ✦</p>
          <p className="font-display italic text-[#e8d9b8] text-sm">
            {turns.length} pernyataan · Topik: "{topic}"
          </p>
          {/* Export actions */}
          <div className="flex gap-2 justify-center">
            <button
              onClick={handleExportDebate}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#b8860b]/40 text-[#e8d9b8] font-sans text-xs hover:border-[#b8860b] transition-colors rounded-sm"
              title="Unduh transkrip debat (.txt)"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Unduh Transkrip
            </button>
            <button
              onClick={handleCopyDebate}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#b8860b]/40 text-[#e8d9b8] font-sans text-xs hover:border-[#b8860b] transition-colors rounded-sm"
              title="Salin transkrip ke clipboard"
            >
              {copied ? (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  Tersalin!
                </>
              ) : (
                <>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Salin
                </>
              )}
            </button>
          </div>
          <div className="flex gap-3 justify-center">
            <button
              onClick={handleReset}
              className="px-5 py-2 border border-[#b8860b]/40 text-[#e8d9b8] font-sans text-sm hover:border-[#b8860b] transition-colors rounded-sm"
            >
              Debat Baru
            </button>
            <button
              onClick={() => navigate("/")}
              className="px-5 py-2 bg-[#b8860b] text-[#3d2f1f] font-sans text-sm font-semibold hover:bg-[#d4a017] transition-colors rounded-sm"
            >
              Kembali ke Galeri
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
