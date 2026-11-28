import React from 'react';
import { Compass, Layers, Play, ShieldCheck, Sparkles } from 'lucide-react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenLevels: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onOpenLevels,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10">
      {/* Top quiet header badge */}
      <div className="flex items-center justify-between">
        <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-2 text-xs font-medium text-sky-200 shadow-lg">
          <Compass className="h-4 w-4 text-amber-400" />
          <span>مختبر الهندسة والعمارة التفاعلي</span>
          <span className="text-slate-500">·</span>
          <span className="text-emerald-300">مناسب للأطفال والمهندسين</span>
        </div>
      </div>

      {/* Main Title Lockup Card positioned cleanly at bottom-right/center-bottom leaving 3D showcase clear */}
      <div className="mx-auto mb-4 w-full max-w-2xl">
        <div className="pointer-events-auto rounded-2xl border border-slate-700/80 bg-slate-900/92 p-6 text-center shadow-2xl md:p-8">
          {/* Bespoke inline SVG Architectural Crest */}
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg">
            <svg
              viewBox="0 0 64 64"
              className="h-11 w-11 text-slate-900"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Isometric Cube + Hard Hat Arch Crest */}
              <path
                d="M32 8L54 20V44L32 56L10 44V20L32 8Z"
                fill="#0f172a"
                fillOpacity="0.16"
                stroke="#0f172a"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M32 32V56M32 32L54 20M32 32L10 20"
                stroke="#0f172a"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M21 25L32 19L43 25"
                stroke="#fef3c7"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white md:text-5xl">
            مِعمار الأمان
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
            صمّم البيوت والجسور والأبراج بالمكعبات، واختبر متانتها بأشعة الإجهاد
            ومحاكاة الزلازل والعواصف ثلاثية الأبعاد مع شروحات صوتية مرحة!
          </p>

          {/* Feature Highlights */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-sky-400" />
              <span>6 مواد هندسية حقيقية</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>حساب إجهاد وأمان دقيق</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>قوالب تعليمية للأطفال</span>
            </span>
          </div>

          {/* Primary CTAs */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onStart}
              className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl bg-amber-400 px-7 py-3.5 text-base font-bold text-slate-950 shadow-lg transition-transform duration-150 hover:scale-[1.02] hover:bg-amber-300 active:scale-[0.98]"
            >
              <Play className="h-5 w-5 fill-slate-950" />
              <span>ابدأ البناء الآن</span>
            </button>
            <button
              onClick={onOpenLevels}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              <span>المستويات والمهام</span>
            </button>
          </div>

          {/* Single flat control-hint line */}
          <p className="mt-5 text-xs text-slate-400">
            انقر للبناء · كليك يمين للحذف · اسحب لتدوير الكاميرا · اضغط Enter
            للبدء
          </p>
        </div>
      </div>
    </div>
  );
};
