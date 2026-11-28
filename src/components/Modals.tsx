import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Hammer,
  ShieldAlert,
  Star,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { LEVELS } from '../data/levels';
import { MATERIAL_LIST } from '../data/materials';
import { LevelConfig, LevelProgress, SafetyReport } from '../types/game';

interface LevelSelectModalProps {
  open: boolean;
  currentLevelId: number;
  progress: Record<number, LevelProgress>;
  onSelectLevel: (id: number) => void;
  onClose: () => void;
}

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  open,
  currentLevelId,
  progress,
  onSelectLevel,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Compass className="h-6 w-6 text-amber-400" />
            <div>
              <h2 className="font-display text-xl font-bold">
                المستويات والمهام الهندسية
              </h2>
              <p className="text-xs text-slate-400">
                اختر مهمة تعليمية أو ادخل مختبر البناء الحر
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {LEVELS.map((lvl) => {
            const p = progress[lvl.id];
            const isCurrent = lvl.id === currentLevelId;
            return (
              <button
                key={lvl.id}
                onClick={() => {
                  onSelectLevel(lvl.id);
                  onClose();
                }}
                className={`flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-right transition-all ${
                  isCurrent
                    ? 'border-amber-400 bg-amber-400/10'
                    : 'border-slate-700/80 bg-slate-800/75 hover:border-slate-500 hover:bg-slate-800'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-display text-xs font-bold text-amber-300">
                    {lvl.badgeAr} · {lvl.difficulty}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {!lvl.isSandbox &&
                      [1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            p && p.stars >= s
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      ))}
                  </div>
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold text-white">
                  {lvl.titleAr}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  {lvl.subtitleAr}
                </p>
                {p?.completed && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>مكتمل · أعلى أمان {p.bestScore}%</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface TestResultModalProps {
  result: {
    open: boolean;
    passed: boolean;
    stars: number;
    reasonAr: string;
  };
  level: LevelConfig;
  report: SafetyReport;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onAutoRepair: () => void;
  onClose: () => void;
  onReplayVoice: () => void;
}

export const TestResultModal: React.FC<TestResultModalProps> = ({
  result,
  level,
  report,
  hasNextLevel,
  onNextLevel,
  onAutoRepair,
  onClose,
  onReplayVoice,
}) => {
  if (!result.open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center text-white shadow-2xl">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            result.passed
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-red-500/20 text-red-400'
          }`}
        >
          {result.passed ? (
            <Award className="h-10 w-10" />
          ) : (
            <ShieldAlert className="h-10 w-10" />
          )}
        </div>

        <h2 className="mt-4 font-display text-2xl font-extrabold">
          {result.passed
            ? 'شهادة الأمان الإنشائي — مبروك!'
            : 'يحتاج المبنى إلى تقوية!'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {result.reasonAr}
        </p>

        {result.passed && !level.isSandbox && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-8 w-8 ${
                  result.stars >= s
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-700'
                }`}
              />
            ))}
          </div>
        )}

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-800/70 p-3 text-xs">
          <div>
            <div className="text-slate-400">درجة الأمان</div>
            <div className="mt-1 font-mono-num text-base font-bold text-white">
              {report.safetyScore}%
            </div>
          </div>
          <div>
            <div className="text-slate-400">التصنيف</div>
            <div className="mt-1 font-mono-num text-base font-bold text-amber-300">
              {report.grade}
            </div>
          </div>
          <div>
            <div className="text-slate-400">معامل الأمان</div>
            <div className="mt-1 font-mono-num text-base font-bold text-emerald-300">
              {report.safetyFactor}x
            </div>
          </div>
        </div>

        {!result.passed && report.recommendationsAr.length > 0 && (
          <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-right text-xs leading-relaxed text-amber-100">
            <span className="font-bold text-amber-300">اقتراح المهندس: </span>
            {report.recommendationsAr[0]}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {result.passed && hasNextLevel && (
            <button
              onClick={onNextLevel}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <span>المستوى التالي</span>
            </button>
          )}
          {!result.passed && (
            <button
              onClick={onAutoRepair}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Wrench className="h-4 w-4" />
              <span>إصلاح وتقوية نقاط الضعف</span>
            </button>
          )}
          <button
            onClick={onReplayVoice}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-semibold text-sky-200 hover:bg-slate-700"
          >
            <Volume2 className="h-4 w-4" />
            <span>استمع للشرح</span>
          </button>
          <button
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <Hammer className="h-4 w-4" />
            <span>متابعة التعديل</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-6 w-6 text-sky-400" />
            <h2 className="font-display text-xl font-bold">
              دليل المهندس الصغير
            </h2>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-200">
          <div className="rounded-xl border border-slate-800 bg-slate-800/60 p-4">
            <h3 className="font-display text-base font-bold text-amber-300">
              كيف تبني وتستكشف؟
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pr-5 text-xs leading-relaxed text-slate-300">
              <li>
                <strong>البناء:</strong> اضغط بالزر الأيسر على شبكة الأرض أو على
                أي وجه مكعب لإضافة مكعب جديد.
              </li>
              <li>
                <strong>الحذف:</strong> اضغط بالزر الأيمن على أي مكعب لإزالته،
                أو اختر أداة الممحاة.
              </li>
              <li>
                <strong>تدوير الكاميرا:</strong> اسحب الفأرة للتدوير، واستخدم
                عجلة الفأرة للتقريب والابتعاد.
              </li>
              <li>
                <strong>أشعة الإجهاد:</strong> فعّلها لتلوين المكعبات بالأخضر
                (آمن)، الأصفر (إجهاد متوسط)، والأحمر (خطر انكسار).
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-sky-300">
              أسرار المواد الهندسية
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MATERIAL_LIST.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-800/60 p-3"
                >
                  <span
                    className="mt-0.5 h-5 w-5 shrink-0 rounded-md border border-white/20"
                    style={{ backgroundColor: m.colorHex }}
                  />
                  <div>
                    <div className="font-display text-xs font-bold text-white">
                      {m.nameAr}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                      {m.kidTipAr}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="cursor-pointer rounded-xl bg-amber-400 px-6 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            فهمت، لنبنِ الآن!
          </button>
        </div>
      </div>
    </div>
  );
};
