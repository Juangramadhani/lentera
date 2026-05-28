import type { Character } from "../characters";

interface Props {
  character: Character;
  onClose: () => void;
}

export default function SourcePanel({ character, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#3d2f1f]/60 backdrop-blur-sm">
      <div className="bg-[#faf6ed] border border-[#b8860b]/40 rounded-sm max-w-lg w-full max-h-[80vh] flex flex-col shadow-2xl animate-fade-in-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#b8860b]/20">
          <div>
            <p className="text-[#b8860b] text-[10px] tracking-widest uppercase font-sans">Sumber Sejarah</p>
            <h3 className="font-serif text-lg text-[#3d2f1f]">{character.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-[#9c8470] hover:text-[#3d2f1f] transition-colors text-lg"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        {/* Quotes */}
        <div className="overflow-y-auto p-5 space-y-5">
          <p className="text-[#9c8470] text-xs font-sans leading-relaxed">
            Berikut kutipan autentik dari tokoh ini yang menjadi referensi karakter AI.
          </p>
          {character.quotes.map((q, i) => (
            <div key={i} className="border-l-2 border-[#b8860b]/50 pl-4">
              <p className="font-display italic text-[#3d2f1f] text-sm leading-relaxed">
                "{q.text}"
              </p>
              <p className="mt-2 text-[#9c8470] text-xs font-sans">— {q.source}</p>
            </div>
          ))}
          <p className="text-[#b8860b]/50 text-[10px] font-sans text-center pt-2">
            ✦ Semua kutipan bersumber dari arsip sejarah publik ✦
          </p>
        </div>
      </div>
    </div>
  );
}
