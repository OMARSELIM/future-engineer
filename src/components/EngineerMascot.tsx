import React, { useState } from 'react';
import { BookOpen, Sparkles, Square, Volume2, X } from 'lucide-react';

export interface PhysicsLesson {
  id: string;
  titleAr: string;
  shortLabelAr: string;
  voiceTextAr: string;
}

export const PHYSICS_LESSONS: PhysicsLesson[] = [
  {
    id: 'gravity',
    titleAr: 'الجاذبية والضغط',
    shortLabelAr: 'الجاذبية',
    voiceTextAr:
      'الجاذبية تسحب كل مكعب للأسفل! لذلك المكعبات في الطابق الأرضي تحمل وزن المبنى كله، ويجب أن تكون من الخرسانة أو الفولاذ القوي!',
  },
  {
    id: 'tension',
    titleAr: 'قوة الشد في الجسور',
    shortLabelAr: 'الجسور',
    voiceTextAr:
      'عندما تبني جسراً طويلاً في الهواء، ينحني وسط الجسر للأسفل! الفولاذ يتحمل الشد والانحناء ببراعة بينما الطوب ينكسر سريعاً.',
  },
  {
    id: 'triangle',
    titleAr: 'سحر المثلث والزلازل',
    shortLabelAr: 'المثلثات',
    voiceTextAr:
      'هل تعلم أن المثلث هو أقوى شكل في الهندسة؟ الدعامة القطرية تصنع مثلثات صلبة تمنع البرج من التأرجح والسقوط وقت الزلزال!',
  },
  {
    id: 'balance',
    titleAr: 'مركز الثقل والتوازن',
    shortLabelAr: 'التوازن',
    voiceTextAr:
      'مثل لاعب السيرك! إذا بنيت البرج مائلاً إلى جهة واحدة خارج الأساسات، سيسحب مركز الثقل المبنى ويسقطه. وزّع الوزن بالتساوي!',
  },
];

interface EngineerMascotProps {
  message: string;
  visible: boolean;
  isSpeaking: boolean;
  mood: 'happy' | 'caution' | 'danger';
  onReplayVoice: () => void;
  onStopVoice: () => void;
  onSelectLesson: (lesson: PhysicsLesson) => void;
  onDismiss: () => void;
  onReopen: () => void;
}

export const EngineerMascot: React.FC<EngineerMascotProps> = ({
  message,
  visible,
  isSpeaking,
  mood,
  onReplayVoice,
  onStopVoice,
  onSelectLesson,
  onDismiss,
  onReopen,
}) => {
  const [lessonsOpen, setLessonsOpen] = useState(false);

  if (!visible) {
    return (
      <button
        onClick={onReopen}
        title="استدعاء المهندس مِعمار"
        className="pointer-events-auto fixed bottom-44 right-4 z-20 flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-400/70 bg-slate-900/95 px-3 py-2 text-xs font-bold text-amber-300 shadow-lg transition-transform hover:scale-105"
      >
        <Sparkles className="h-4 w-4 text-amber-400" />
        <span>اسأل المهندس مِعمار</span>
      </button>
    );
  }

  const borderTone =
    mood === 'danger'
      ? 'border-red-500/80'
      : mood === 'caution'
        ? 'border-amber-400/80'
        : 'border-emerald-500/70';

  return (
    <div className="pointer-events-auto fixed bottom-44 right-4 z-20 w-[min(360px,90vw)]">
      <div
        className={`rounded-2xl border-2 ${borderTone} bg-slate-900/96 p-3.5 text-white shadow-2xl`}
      >
        <div className="flex items-start gap-3">
          {/* Expressive Virtual Assistant Avatar */}
          <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 p-1">
            <svg
              viewBox="0 0 64 64"
              className="h-11 w-11"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Shoulders / Safety Vest */}
              <path
                d="M14 58C14 49 21 45 32 45C43 45 50 49 50 58"
                fill="#0284c7"
              />
              <path d="M24 46L27 58H37L40 46" fill="#f59e0b" />
              {/* Face */}
              <circle cx="32" cy="33" r="14" fill="#fde68a" />
              {/* Hard hat */}
              <path
                d="M15 26C15 16 22.5 9 32 9C41.5 9 49 16 49 26H15Z"
                fill="#f59e0b"
              />
              <rect
                x="11"
                y="24"
                width="42"
                height="4.5"
                rx="2.2"
                fill="#fbbf24"
              />
              <rect x="29.5" y="11" width="5" height="11" rx="2" fill="#fef3c7" />
              {/* Eyes */}
              <circle cx="26.5" cy="32.5" r="2.2" fill="#0f172a" />
              <circle cx="37.5" cy="32.5" r="2.2" fill="#0f172a" />
              {/* Eyebrows when alert */}
              {mood === 'danger' && (
                <>
                  <path
                    d="M23 28.5L29 30"
                    stroke="#7c2d12"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M41 28.5L35 30"
                    stroke="#7c2d12"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </>
              )}
              {/* Expressive Mouth */}
              {isSpeaking ? (
                <ellipse cx="32" cy="39.5" rx="4.2" ry="3" fill="#7c2d12" />
              ) : mood === 'danger' ? (
                <path
                  d="M27 41C29 38.5 35 38.5 37 41"
                  stroke="#0f172a"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M26.5 38.5C28.5 41.5 35.5 41.5 37.5 38.5"
                  stroke="#0f172a"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-extrabold text-amber-300">
                  المهندس مِعمار
                </span>
                {isSpeaking && (
                  <span className="text-[10px] font-semibold text-sky-300">
                    · يتحدث...
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {isSpeaking ? (
                  <button
                    onClick={onStopVoice}
                    title="إيقاف الصوت"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-red-500/20 px-2 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-500/35"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>إيقاف</span>
                  </button>
                ) : (
                  <button
                    onClick={onReplayVoice}
                    title="استمع للشرح الصوتي"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-500/20 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/35"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>اسمع</span>
                  </button>
                )}

                <button
                  onClick={() => setLessonsOpen((o) => !o)}
                  title="دروس الفيزياء الممتعة"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    lessonsOpen
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-amber-200 hover:bg-slate-700'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>فيزياء</span>
                </button>

                <button
                  onClick={onDismiss}
                  title="تصغير المساعد"
                  className="cursor-pointer rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-1.5 text-xs leading-relaxed text-slate-100">
              {message}
            </p>
          </div>
        </div>

        {/* Interactive Kid-Friendly Physics Mini-Lessons */}
        {lessonsOpen && (
          <div className="mt-3 border-t border-slate-800 pt-2.5">
            <div className="mb-1.5 text-[11px] font-bold text-sky-300">
              اختر درساً صوتياً سريعاً في الفيزياء:
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PHYSICS_LESSONS.map((lesson) => (
                <button
                  key={lesson.id}
                  onClick={() => onSelectLesson(lesson)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/90 px-2.5 py-1.5 text-right text-[11px] font-semibold text-slate-200 transition-colors hover:border-amber-400/70 hover:bg-slate-800 hover:text-white"
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span className="truncate">{lesson.shortLabelAr}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
