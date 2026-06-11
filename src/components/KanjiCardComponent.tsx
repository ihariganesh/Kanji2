import React, { useState } from 'react';
import { KanjiCard, ProgressiveStep } from '../types';
import { SIMILAR_KANJI_MAP } from '../simData';

interface KanjiCardProps {
  card: KanjiCard;
  isFlipped: boolean;
  onFlip: () => void;
  progressiveStep: ProgressiveStep;
  onCycleProgressive: (e: React.MouseEvent) => void;
  onNext: () => void;
  onPrev: () => void;
  status: 'known' | 'difficult' | 'none';
  onMarkStatus: (status: 'known' | 'difficult' | 'none') => void;
  onJumpToKanji?: (kanji: string) => void;
}

export const KanjiCardComponent: React.FC<KanjiCardProps> = ({
  card,
  isFlipped,
  onFlip,
  progressiveStep,
  onCycleProgressive,
  onNext,
  onPrev,
  status,
  onMarkStatus,
  onJumpToKanji,
}) => {
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const minSwipeDistance = 50;

    if (distance > minSwipeDistance) {
      // Swiped Left -> Go to Next
      onNext();
    } else if (distance < -minSwipeDistance) {
      // Swiped Right -> Go to Previous
      onPrev();
    }
  };

  // Button labels for progressive reveals
  const getProgressiveBtnLabel = () => {
    if (progressiveStep === 'words') return 'Show Reading';
    if (progressiveStep === 'furigana') return 'Show Meaning';
    return 'Hide Details';
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center">
      {/* 3D Card Glass Container */}
      <div
        id={`card-container-${card.id}`}
        className="w-full aspect-[4/5] cursor-pointer perspective-1000 select-none group"
        onClick={(e) => {
          // If user clicked inside status actions or reveal button, do not flip card
          const target = e.target as HTMLElement;
          if (target.closest('.no-flip')) return;
          onFlip();
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className={`relative w-full h-full duration-700 transform-style-3d ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* FRONT SIDE (Single Large Kanji) */}
          <div className="absolute inset-0 w-full h-full p-6 bg-[#fbfbfa] dark:bg-[#252520] border border-[#e5e2d1] dark:border-[#403f38] rounded-[32px] shadow-[0_20px_50px_rgba(90,90,64,0.12)] backface-hidden flex flex-col justify-between items-center overflow-hidden transition-colors duration-300">
            {/* Top accent header line */}
            <div className="absolute top-0 inset-x-0 h-1 bg-[#5a5a40]"></div>

            <div className="w-full flex justify-between items-center text-xs font-mono text-[#8c8979]">
              <span className="uppercase tracking-[0.15em] text-[10px]">Somatome N3 | Week {card.week}</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#f0eee0] dark:bg-[#1a1a16] text-[#8c8979] font-mono">
                {status === 'known' ? '✓ Known' : status === 'difficult' ? '⭐ Difficult' : '• New'}
              </span>
            </div>

            {/* Giant Kanji */}
            <div className="my-auto flex flex-col items-center">
              <h1 className="text-8xl sm:text-9xl font-bold font-serif text-[#3d3d33] dark:text-[#eae7d9] select-none tracking-tight leading-none filter drop-shadow-sm transition-transform duration-300 group-hover:scale-105">
                {card.kanji}
              </h1>
              <p className="mt-4 text-[10px] tracking-[0.2em] text-[#8c8979] uppercase select-none font-serif font-bold">
                Core Kanji Character
              </p>
              
              {SIMILAR_KANJI_MAP[card.kanji] && SIMILAR_KANJI_MAP[card.kanji].length > 0 && (
                <div className="mt-6 flex flex-col items-center no-flip" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[9px] uppercase tracking-widest text-[#a3a08d] dark:text-[#5c5b52] font-semibold mb-2">
                    Visually Similar
                  </span>
                  <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-[200px]">
                    {SIMILAR_KANJI_MAP[card.kanji].slice(0, 5).map(sk => (
                      <button
                        key={sk}
                        onClick={() => onJumpToKanji && onJumpToKanji(sk)}
                        className="w-8 h-8 rounded border border-[#e5e2d1] dark:border-[#403f38] text-sm font-serif hover:bg-[#f0eee0] dark:hover:bg-[#34332d] shadow-sm transform active:scale-95 transition-all text-[#3d3d33] dark:text-[#eae7d9]"
                      >
                        {sk}
                      </button>
                    ))}
                    {SIMILAR_KANJI_MAP[card.kanji].length > 5 && (
                      <span className="text-[10px] text-[#a3a08d] ml-1">+{SIMILAR_KANJI_MAP[card.kanji].length - 5}</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Flip action prompt */}
            <div className="text-[10px] uppercase tracking-widest text-[#a3a08d] dark:text-[#5c5b52] animate-pulse font-serif font-bold">
              Tap or Spacebar to Flip
            </div>
          </div>

          {/* BACK SIDE (Vocabulary breakdown) */}
          <div className="absolute inset-0 w-full h-full p-6 bg-[#fbfbfa] dark:bg-[#252520] border border-[#e5e2d1] dark:border-[#403f38] rounded-[32px] shadow-[0_20px_50px_rgba(90,90,64,0.12)] rotate-y-180 backface-hidden flex flex-col justify-between overflow-hidden transition-colors duration-300">
            {/* Top accent header line */}
            <div className="absolute top-0 inset-x-0 h-1 bg-[#5a5a40]"></div>

            {/* Header info */}
            <div className="w-full flex justify-between items-center text-[10px] font-mono text-[#8c8979] pb-2 border-b border-[#e5e2d1] dark:border-[#3a3932]">
              <span className="tracking-[0.1em] uppercase font-bold text-xs font-sans">Vocabulary Stack</span>
              <span className="font-bold text-[#3d3d33] dark:text-[#eae7d9] font-serif text-sm">{card.kanji}</span>
            </div>

            {/* Vocabulary list with scrolling */}
            <div className="flex-1 my-4 overflow-y-auto pr-1 space-y-3 scrollbar-thin">
              {card.words.map((word, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-white dark:bg-[#20201c] border border-[#e5e2d1] dark:border-[#3a3932] rounded-xl hover:bg-[#fcfbf7] dark:hover:bg-[#2e2d27] transition-all"
                >
                  {/* Kanji Word */}
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-bold text-[#3d3d33] dark:text-[#eae7d9] font-serif tracking-wide">
                      {word.kanji}
                    </span>
                    
                    {/* Reading marker */}
                    <span className={`text-sm font-semibold text-[#5a5a40] dark:text-[#c4c2b2] font-serif transition-all duration-300 ${
                      progressiveStep !== 'words' ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
                    }`}>
                      {word.furigana}
                    </span>
                  </div>

                  {/* English Meaning */}
                  <div className={`mt-1.5 text-xs text-[#3d3d33] dark:text-[#eae7d9] border-t border-dotted border-[#e5e2d1] dark:border-[#3a3932] pt-1.5 transition-all duration-300 ${
                    progressiveStep === 'meaning' ? 'opacity-100 block' : 'opacity-0 hidden'
                  }`}>
                    <span className="text-[#a3a08d] font-serif font-bold italic mr-1">en:</span>
                    <span className="font-serif font-medium italic">{word.meaning}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Back action drawer */}
            <div className="no-flip w-full pt-3 border-t border-[#e5e2d1] dark:border-[#3a3932] flex flex-col gap-3">
              {/* Progressive reveal controls */}
              <button
                id="progressive-reveal"
                onClick={onCycleProgressive}
                className="w-full py-3.5 px-4 rounded-xl font-sans font-bold text-xs uppercase tracking-widest text-center shadow-md flex justify-center items-center gap-2 transform active:scale-95 duration-150 transition-all bg-[#5a5a40] hover:bg-[#4a4a34] text-white"
              >
                {getProgressiveBtnLabel()}
              </button>

              {/* Mark status footer */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="mark-known"
                  onClick={() => onMarkStatus(status === 'known' ? 'none' : 'known')}
                  className={`py-2 px-2 rounded-lg text-xs font-sans font-bold uppercase tracking-wider text-center border transition-all duration-150 transform active:scale-95 ${
                    status === 'known'
                      ? 'bg-[#5a5a40]/15 border-[#5a5a40] text-[#5a5a40]'
                      : 'bg-[#f0eee0] dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] text-[#3d3d33] dark:text-[#eae7d9] hover:bg-[#e5e2d1]'
                  }`}
                >
                  {status === 'known' ? '✓ Known' : 'Mark Known'}
                </button>
                <button
                  id="mark-difficult"
                  onClick={() => onMarkStatus(status === 'difficult' ? 'none' : 'difficult')}
                  className={`py-2 px-2 rounded-lg text-xs font-sans font-bold uppercase tracking-wider text-center border transition-all duration-150 transform active:scale-95 ${
                    status === 'difficult'
                      ? 'bg-[#c25e4d]/15 border-[#c25e4d] text-[#c25e4d]'
                      : 'bg-[#f0eee0] dark:bg-[#1a1a16] border-[#e5e2d1] dark:border-[#3a3932] text-[#3d3d33] dark:text-[#eae7d9] hover:bg-[#e5e2d1]'
                  }`}
                >
                  {status === 'difficult' ? '⭐ Difficult' : 'Mark Difficult'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
