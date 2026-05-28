import { useNavigate } from "react-router-dom";
import { characters } from "../characters";
import CharacterCard from "../components/CharacterCard";
import { useDarkMode } from "../lib/useDarkMode";

export default function GalleryPage() {
  const navigate = useNavigate();
  const { dark, toggleDark } = useDarkMode();

  return (
    <div className="min-h-screen bg-[#f4ecd8] relative">
      {/* Header */}
      <header className="relative pt-12 pb-6 px-6 text-center overflow-hidden">
        {/* Decorative top border */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#b8860b] to-transparent" />

        {/* Dark mode toggle */}
        <button
          onClick={toggleDark}
          className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center text-[#9c8470] hover:text-[#b8860b] border border-[#b8860b]/20 hover:border-[#b8860b]/40 rounded-sm transition-colors"
          title={dark ? "Mode Terang" : "Mode Gelap"}
          aria-label={dark ? "Ke Mode Terang" : "Ke Mode Gelap"}
        >
          {dark ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>

        {/* Lantern icon placeholder */}
        <div className="flex justify-center mb-4">
          <div className="relative">
            <div className="w-10 h-10 border-2 border-[#b8860b] rotate-45 flex items-center justify-center">
              <div className="w-4 h-4 bg-[#b8860b]/40 rotate-0" />
            </div>
            <div className="absolute -inset-2 border border-[#b8860b]/20 rotate-45" />
          </div>
        </div>

        {/* App name */}
        <h1 className="font-serif text-5xl md:text-6xl font-bold text-[#3d2f1f] tracking-tight leading-none">
          Lentera
        </h1>
        <div className="ornament-divider max-w-xs mx-auto my-3">
          <span className="text-[#b8860b] text-xs tracking-widest uppercase font-sans">
            Bicara dengan Sejarah
          </span>
        </div>
        <p className="font-display italic text-[#6b5744] text-lg max-w-lg mx-auto leading-relaxed">
          Setiap tokoh adalah lentera. Nyalakan, dan masa lalu akan bercerita.
        </p>

        {/* Decorative rule */}
        <div className="mt-6 flex items-center justify-center gap-4">
          <div className="h-px w-16 bg-[#b8860b]/30" />
          <span className="text-[#b8860b]/50 text-xs">✦ ✦ ✦</span>
          <div className="h-px w-16 bg-[#b8860b]/30" />
        </div>
      </header>

      {/* Section heading */}
      <section className="max-w-5xl mx-auto px-6 py-4">
        <div className="flex items-baseline gap-4 mb-8">
          <div>
            <p className="text-[#b8860b] text-[11px] font-sans tracking-widest uppercase mb-1">
              Galeri Tokoh
            </p>
            <h2 className="font-serif text-2xl text-[#3d2f1f]">
              Pilih tokoh untuk memulai percakapan
            </h2>
          </div>
          <div className="h-px flex-1 bg-[#b8860b]/20 mt-1" />
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 stagger-children">
          {characters.map((char, i) => (
            <CharacterCard
              key={char.id}
              character={char}
              onClick={() => navigate(`/chat/${char.id}`)}
              style={{ animationDelay: `${0.1 + i * 0.15}s` }}
            />
          ))}
        </div>

      </section>

      {/* Mode Debat — aktif */}
      <section className="max-w-5xl mx-auto px-6 py-8 mt-4">
        <button
          onClick={() => navigate("/debate")}
          className="w-full relative bg-[#3d2f1f] rounded-sm overflow-hidden p-8 text-center group hover:bg-[#2a1f12] transition-colors"
        >
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage: "repeating-linear-gradient(45deg, #b8860b 0, #b8860b 1px, transparent 0, transparent 50%)",
              backgroundSize: "10px 10px",
            }}
          />
          <div className="relative z-10">
            <p className="text-[#b8860b] text-[11px] tracking-widest uppercase font-sans mb-2">
              ✦ Fitur Spesial ✦
            </p>
            <h3 className="font-serif text-3xl text-[#f4ecd8] font-semibold mb-3">
              Mode Debat
            </h3>
            <p className="text-[#9c8470] font-sans text-sm max-w-md mx-auto">
              Pilih dua tokoh, masukkan topik — dan saksikan mereka berdebat tentang isu-isu besar. Siapa yang paling meyakinkan?
            </p>
            <div className="mt-5 inline-flex items-center gap-4 text-[#e8d9b8]/70 text-sm font-sans">
              <span>Soekarno</span>
              <span className="text-[#b8860b] font-bold">vs</span>
              <span>Hatta</span>
            </div>
            <div className="mt-4 inline-flex items-center gap-2 text-[#b8860b] text-xs font-sans tracking-wider group-hover:gap-3 transition-all">
              <span>Coba Sekarang</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </div>
          </div>
        </button>
      </section>

      {/* Footer */}
      <footer className="text-center py-8 px-6 border-t border-[#b8860b]/15 mt-4">
        <p className="text-[#9c8470] text-xs font-sans">
          Dibuat dengan ❤ untuk #JuaraVibeCoding · Bertenaga Gemini API
        </p>
        <div className="mt-2 flex items-center justify-center gap-3 text-[#b8860b]/30 text-xs">
          <span>✦</span>
          <span className="text-[#9c8470]/50">Semua respons adalah interpretasi AI berdasarkan sumber sejarah</span>
          <span>✦</span>
        </div>
      </footer>
    </div>
  );
}
