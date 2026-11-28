import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  HelpCircle,
  Map,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LevelConfig, SafetyReport } from '../types/game';

interface TopHudProps {
  level: LevelConfig;
  report: SafetyReport;
  showStressView: boolean;
  onToggleStressView: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenLevels: () => void;
  onOpenHelp: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  level,
  report,
  showStressView,
  onToggleStressView,
  muted,
  onToggleMute,
  onOpenLevels,
  onOpenHelp,
}) => {
  const blocksMet = report.totalBlocks >= level.goal.minBlocks;
  const heightMet = report.maxHeight >= level.goal.minHeight;
  const spanMet = !level.goal.minSpan || report.maxSpan >= level.goal.minSpan;

  const isDanger =
    report.totalBlocks > 0 &&
    (report.grade === 'F' ||
      report.failedKeys.length > 0 ||
      report.safetyScore < 45);
  const isCaution =
    report.totalBlocks > 0 &&
    !isDanger &&
    (report.grade === 'C' || report.criticalCount > 0 || report.cautionCount > 0);

  const badgeTone = isDanger
    ? 'border-red-500 bg-red-950/95 text-red-50'
    : isCaution
      ? 'border-amber-400 bg-amber-950/95 text-amber-50'
      : 'border-emerald-500 bg-emerald-950/95 text-emerald-50';

  const statusColorBar = isDanger
    ? 'bg-red-500'
    : isCaution
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-3 p-3.5 md:p-4">
      {/* Right Zone (RTL Start): Mission Objective & Quick Actions */}
      <div className="pointer-events-auto flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900/94 px-3.5 py-2.5 text-white shadow-lg">
          <button
            onClick={onOpenLevels}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
          >
            <Map className="h-3.5 w-3.5" />
            <span>{level.badgeAr}</span>
          </button>

          <span className="font-display text-sm font-bold text-white">
            {level.titleAr}
          </span>

          <span className="hidden text-slate-600 sm:inline">|</span>

          {!level.isSandbox && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span
                className={`inline-flex items-center gap-1 font-mono-num ${
                  blocksMet ? 'text-emerald-300' : 'text-slate-300'
                }`}
              >
                {blocksMet && <CheckCircle2 className="h-3.5 w-3.5" />}
                مكعبات: {report.totalBlocks}/{level.goal.minBlocks}
              </span>
              <span className="text-slate-600">·</span>
              <span
                className={`inline-flex items-center gap-1 font-mono-num ${
                  heightMet ? 'text-emerald-300' : 'text-slate-300'
                }`}
              >
                {heightMet && <CheckCircle2 className="h-3.5 w-3.5" />}
                ارتفاع: {report.maxHeight}/{level.goal.minHeight}
              </span>
              {level.goal.minSpan && (
                <>
                  <span className="text-slate-600">·</span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono-num ${
                      spanMet ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    {spanMet && <CheckCircle2 className="h-3.5 w-3.5" />}
                    امتداد: {report.maxSpan}/{level.goal.minSpan}
                  </span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-1 border-r border-slate-700 pr-2">
            <button
              onClick={onToggleMute}
              title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-red-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-sky-300" />
              )}
            </button>
            <button
              onClick={onOpenHelp}
              title="دليل المهندس الصغير"
              className="cursor-pointer rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Left Zone (RTL End): Simple Color-Coded Safety Light & Stress X-Ray */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        <div
          className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 py-2 shadow-lg ${badgeTone}`}
        >
          {/* Clear Green / Amber / Red Safety Indicator Block */}
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-950 shadow-sm ${statusColorBar}`}
            >
              {isDanger ? (
                <ShieldAlert className="h-5 w-5 text-white" />
              ) : isCaution ? (
                <AlertTriangle className="h-5 w-5 text-slate-950" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-slate-950" />
              )}
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs font-extrabold">
                  {report.simpleStatusAr}
                </span>
                <span className="font-mono-num text-xs font-bold opacity-85">
                  ({report.grade})
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] opacity-90 font-mono-num">
                <span>الأمان: {report.safetyScore}%</span>
                <span>·</span>
                <span>المعامل: {report.safetyFactor}x</span>
              </div>
            </div>
          </div>

          <div className="border-r border-white/15 pr-2.5">
            <button
              onClick={onToggleStressView}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                showStressView
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'bg-slate-800/90 text-slate-100 hover:bg-slate-700'
              }`}
            >
              {showStressView ? (
                <Activity className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              <span>{showStressView ? 'إخفاء الألوان' : 'أشعة الأمان'}</span>
            </button>
          </div>
        </div>

        {/* Clean Color Key Legend when Stress View is active (or when danger exists) */}
        {(showStressView || isDanger) && (
          <div className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-900/92 px-3 py-1.5 text-[11px] font-medium text-slate-200 shadow-md">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              <span>أخضر: مستقر وآمن</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
              <span>أصفر: إجهاد متوسط</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
              <span>أحمر: خطر يحتاج تدعيم</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
