import React from 'react';
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  CloudSnow,
  Eraser,
  Hammer,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  SquareActivity,
  Sun,
  Trash2,
  Wand2,
  Wind,
} from 'lucide-react';
import { MATERIAL_LIST } from '../data/materials';
import {
  ActiveTool,
  DockTab,
  LevelConfig,
  MaterialId,
  SafetyReport,
  WeatherState,
} from '../types/game';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  activeTool: ActiveTool;
  onToolChange: (tool: ActiveTool) => void;
  activeMaterial: MaterialId;
  onMaterialChange: (mat: MaterialId) => void;
  showBlueprint: boolean;
  onToggleBlueprint: () => void;
  onApplyBlueprint: () => void;
  onUndo: () => void;
  onClear: () => void;
  canUndo: boolean;
  level: LevelConfig;
  weather: WeatherState;
  onWeatherChange: (w: WeatherState) => void;
  isSimulating: boolean;
  onRunSafetyTest: () => void;
  onCameraPreset: (preset: 'isometric' | 'front' | 'side' | 'top') => void;
  report: SafetyReport;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  collapsed,
  onToggleCollapse,
  activeTab,
  onTabChange,
  activeTool,
  onToolChange,
  activeMaterial,
  onMaterialChange,
  showBlueprint,
  onToggleBlueprint,
  onApplyBlueprint,
  onUndo,
  onClear,
  canUndo,
  level,
  weather,
  onWeatherChange,
  isSimulating,
  onRunSafetyTest,
  onCameraPreset,
  report,
}) => {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-3 transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Drawer Handle */}
      <button
        onClick={onToggleCollapse}
        className="pointer-events-auto mb-1 inline-flex cursor-pointer items-center gap-1.5 rounded-t-xl border border-b-0 border-slate-700/80 bg-slate-900/95 px-4 py-1 text-xs font-semibold text-slate-200 shadow-md transition-colors hover:bg-slate-800 hover:text-white"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-amber-400" />
            <span>إظهار أدوات البناء والاختبار (H)</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-amber-400" />
            <span>إخفاء اللوحة (H)</span>
          </>
        )}
      </button>

      {/* Main Dock Container */}
      <div className="pointer-events-auto w-full max-w-[940px] rounded-2xl border border-slate-700/85 bg-slate-900/95 p-3 text-white shadow-2xl">
        {/* Top Row: Segmented Tabs + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-1 rounded-xl bg-slate-800/90 p-1">
            <button
              onClick={() => onTabChange('build')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'build'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              <span>البناء والمواد</span>
            </button>
            <button
              onClick={() => onTabChange('weather')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'weather'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              <span>الطقس والزلازل</span>
            </button>
            <button
              onClick={() => onTabChange('report')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'report'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <SquareActivity className="h-3.5 w-3.5" />
              <span>تقرير الإجهاد</span>
            </button>
          </div>

          {/* Camera Presets + Big Run Test Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-1 rounded-xl bg-slate-800/80 p-1 sm:flex">
              <Camera className="mx-1 h-3.5 w-3.5 text-slate-400" />
              {(
                [
                  ['isometric', 'ثلاثي'],
                  ['front', 'أمامي'],
                  ['side', 'جانبي'],
                  ['top', 'علوي'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => onCameraPreset(id)}
                  className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              onClick={onRunSafetyTest}
              disabled={isSimulating || report.totalBlocks === 0}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold shadow-md transition-transform whitespace-nowrap shrink-0 ${
                isSimulating
                  ? 'cursor-wait bg-amber-500 text-slate-950'
                  : report.totalBlocks === 0
                    ? 'cursor-not-allowed bg-slate-700 text-slate-400'
                    : 'bg-emerald-500 text-slate-950 hover:scale-[1.02] hover:bg-emerald-400 active:scale-[0.98]'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                {isSimulating
                  ? 'جاري اختبار المبنى...'
                  : level.isSandbox
                    ? 'اختبار الطقس الحالي'
                    : 'ابدأ اختبار الأمان!'}
              </span>
            </button>
          </div>
        </div>

        {/* Tab 1: Build & Kid-Friendly Templates */}
        {activeTab === 'build' && (
          <div className="mt-2.5 flex flex-col gap-2.5">
            {/* Material Cards Row */}
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {MATERIAL_LIST.map((mat) => {
                const selected =
                  activeTool === 'build' && activeMaterial === mat.id;
                return (
                  <button
                    key={mat.id}
                    onClick={() => {
                      onToolChange('build');
                      onMaterialChange(mat.id);
                    }}
                    className={`group flex cursor-pointer flex-col items-start rounded-xl border p-2 text-right transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-400/15 shadow-sm'
                        : 'border-slate-700/80 bg-slate-800/75 hover:border-slate-500 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span
                        className="h-4 w-4 shrink-0 rounded-md border border-white/25"
                        style={{ backgroundColor: mat.colorHex }}
                      />
                      <span className="font-mono-num text-[10px] text-slate-400">
                        {mat.compressionStrength} MPa
                      </span>
                    </div>
                    <span className="mt-1.5 font-display text-xs font-bold text-white">
                      {mat.shortNameAr}
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                      {mat.isBracing
                        ? 'مقاومة زلازل'
                        : mat.id === 'steel'
                          ? 'جسور وأبراج'
                          : mat.id === 'concrete'
                            ? 'أساسات قوية'
                            : mat.id === 'timber'
                              ? 'خفيف ومرن'
                              : mat.id === 'glass'
                                ? 'نوافذ مشرقة'
                                : 'جدران كلاسيكية'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tool Actions & Template Helpers */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => onToolChange('build')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    activeTool === 'build'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5" />
                  <span>وضع البناء</span>
                </button>
                <button
                  onClick={() => onToolChange('erase')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    activeTool === 'erase'
                      ? 'bg-red-500 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>ممحاة</span>
                </button>
                <button
                  onClick={onUndo}
                  disabled={!canUndo}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>تراجع</span>
                </button>
                <button
                  onClick={onClear}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-red-900/60 hover:text-red-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>مسح</span>
                </button>
              </div>

              {/* Kid-Friendly Blueprint Helpers */}
              {level.blueprintBlocks.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={onToggleBlueprint}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      showBlueprint
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>{showBlueprint ? 'إخفاء القالب' : 'إظهار القالب'}</span>
                  </button>
                  <button
                    onClick={onApplyBlueprint}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400/20 px-3 py-1.5 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-400/30"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>بناء القالب التعليمي</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Weather & Earthquake Simulation */}
        {activeTab === 'weather' && (
          <div className="mt-2.5 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
              {/* Earthquake */}
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-amber-300">
                    <Activity className="h-3.5 w-3.5" />
                    الزلزال
                  </span>
                  <span className="font-mono-num font-bold text-white">
                    {weather.earthquake.toFixed(1)} ريختر
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={0.5}
                  value={weather.earthquake}
                  onChange={(e) =>
                    onWeatherChange({
                      ...weather,
                      earthquake: parseFloat(e.target.value),
                    })
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </div>

              {/* Wind */}
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-sky-300">
                    <Wind className="h-3.5 w-3.5" />
                    الرياح
                  </span>
                  <span className="font-mono-num font-bold text-white">
                    {weather.windSpeed} كم/س
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={140}
                  step={5}
                  value={weather.windSpeed}
                  onChange={(e) =>
                    onWeatherChange({
                      ...weather,
                      windSpeed: parseInt(e.target.value, 10),
                    })
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </div>

              {/* Rain */}
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-cyan-300">
                    <CloudRain className="h-3.5 w-3.5" />
                    الأمطار
                  </span>
                  <span className="font-mono-num font-bold text-white">
                    {weather.rainIntensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={weather.rainIntensity}
                  onChange={(e) =>
                    onWeatherChange({
                      ...weather,
                      rainIntensity: parseInt(e.target.value, 10),
                    })
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </div>

              {/* Snow */}
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-slate-200">
                    <CloudSnow className="h-3.5 w-3.5" />
                    ثقل الثلوج
                  </span>
                  <span className="font-mono-num font-bold text-white">
                    {weather.snowLoad}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={weather.snowLoad}
                  onChange={(e) =>
                    onWeatherChange({
                      ...weather,
                      snowLoad: parseInt(e.target.value, 10),
                    })
                  }
                  className="mt-2 w-full cursor-pointer"
                />
              </div>
            </div>

            {/* Weather Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() =>
                    onWeatherChange({
                      earthquake: 0,
                      windSpeed: 15,
                      rainIntensity: 0,
                      snowLoad: 0,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-amber-200 hover:bg-slate-700"
                >
                  <Sun className="h-3.5 w-3.5" />
                  <span>يوم هادئ</span>
                </button>
                <button
                  onClick={() =>
                    onWeatherChange({
                      earthquake: 1.0,
                      windSpeed: 85,
                      rainIntensity: 85,
                      snowLoad: 0,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-sky-200 hover:bg-slate-700"
                >
                  <CloudRain className="h-3.5 w-3.5" />
                  <span>عاصفة ممطرة</span>
                </button>
                <button
                  onClick={() =>
                    onWeatherChange({
                      earthquake: 0.5,
                      windSpeed: 55,
                      rainIntensity: 0,
                      snowLoad: 90,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <CloudSnow className="h-3.5 w-3.5" />
                  <span>عاصفة ثلجية</span>
                </button>
                <button
                  onClick={() =>
                    onWeatherChange({
                      earthquake: 6.5,
                      windSpeed: 40,
                      rainIntensity: 10,
                      snowLoad: 0,
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs text-red-300 hover:bg-slate-700"
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>زلزال 6.5 ريختر</span>
                </button>
              </div>

              {!level.isSandbox && (
                <button
                  onClick={() => onWeatherChange(level.goal.testWeather)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>ضبط طقس اختبار المستوى</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Engineering Structural Report */}
        {activeTab === 'report' && (
          <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="grid grid-cols-2 gap-2 md:col-span-2 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="text-[11px] text-slate-400">أقصى إجهاد ضغط</div>
                <div className="mt-1 font-mono-num text-base font-bold text-white">
                  {report.maxCompressionMPa} MPa
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="text-[11px] text-slate-400">مقاومة الزلازل</div>
                <div className="mt-1 font-mono-num text-base font-bold text-amber-300">
                  {report.seismicRating}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="text-[11px] text-slate-400">مقاومة الرياح</div>
                <div className="mt-1 font-mono-num text-base font-bold text-sky-300">
                  {report.windRating}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
                <div className="text-[11px] text-slate-400">توازن الكتلة</div>
                <div className="mt-1 font-mono-num text-base font-bold text-emerald-300">
                  {report.stabilityBalance}%
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-800/70 p-2.5">
              <div className="font-display text-xs font-bold text-amber-300">
                نصيحة المهندس المرحة:
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-100">
                {report.playfulTipsAr[0] ?? report.recommendationsAr[0]}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
