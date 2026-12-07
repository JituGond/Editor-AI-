import React, { useState } from 'react';
import { Film, Music2, Sparkles, BookOpen, Layers } from 'lucide-react';

interface CardVisualProps {
  id: string;
  image?: string;
  gradient: string;
  alt: string;
  className?: string;
}

export const CardVisual: React.FC<CardVisualProps> = ({
  id,
  image,
  gradient,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (image && !imgFailed) {
    return (
      <img
        src={image}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={className}
      />
    );
  }

  // Bespoke dark-cinema graphic fallback / intentional typographic-art card for slots without raster assets
  const renderArt = () => {
    if (id.includes('music')) {
      return (
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
            <Music2 className="w-6 h-6 text-[#00E5B0]" />
          </div>
          <div className="flex items-end gap-1 h-8">
            {[40, 85, 60, 100, 55, 90, 45].map((h, idx) => (
              <span
                key={idx}
                style={{ height: `${h}%` }}
                className="w-1.5 rounded-full bg-gradient-to-t from-[#0099FF] to-[#00E5B0]"
              />
            ))}
          </div>
        </div>
      );
    }

    if (id.includes('collab')) {
      return (
        <div className="grid grid-cols-2 gap-1.5 w-24 h-20 p-1.5 rounded-xl bg-black/40 border border-white/15">
          <div className="rounded-lg bg-gradient-to-b from-[#00E5B0]/30 to-[#0099FF]/20 flex items-center justify-center">
            <div className="w-5 h-5 rounded-full border-2 border-[#00E5B0]" />
          </div>
          <div className="rounded-lg bg-gradient-to-b from-[#0099FF]/30 to-indigo-500/20 flex items-center justify-center">
            <div className="w-5 h-5 rounded-full border-2 border-[#0099FF]" />
          </div>
        </div>
      );
    }

    if (id.includes('knowledge')) {
      return (
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-2xl bg-[#00E5B0]/15 border border-[#00E5B0]/30 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-[#00E5B0]" />
          </div>
          <div className="w-20 h-1.5 rounded-full bg-white/20" />
          <div className="w-14 h-1.5 rounded-full bg-white/10" />
        </div>
      );
    }

    if (id.includes('fruit')) {
      return (
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-lime-400/30 to-emerald-500/20 border border-lime-300/30 flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-lime-300" />
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2">
        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
          {id.includes('story') ? (
            <Film className="w-6 h-6 text-[#00E5B0]" />
          ) : (
            <Layers className="w-6 h-6 text-[#0099FF]" />
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center relative overflow-hidden`}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 25% 20%, rgba(0, 229, 176, 0.35), transparent 55%), radial-gradient(circle at 80% 80%, rgba(0, 153, 255, 0.3), transparent 55%)',
        }}
      />
      <div className="relative z-10">{renderArt()}</div>
    </div>
  );
};
