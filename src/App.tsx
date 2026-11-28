/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { BottomDock } from './components/BottomDock';
import {
  EngineerMascot,
  PHYSICS_LESSONS,
  PhysicsLesson,
} from './components/EngineerMascot';
import {
  HelpGuideModal,
  LevelSelectModal,
  TestResultModal,
} from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { LEVELS } from './data/levels';
import { MATERIAL_LIST, MATERIALS } from './data/materials';
import { analyzeStructure, voxelKey } from './engine/structuralSolver';
import { WorldScene } from './three/WorldScene';
import {
  ActiveTool,
  DockTab,
  GameScreen,
  LevelProgress,
  MaterialId,
  VoxelBlock,
  WeatherState,
} from './types/game';

const STORAGE_KEY = 'mimar_alaman_progress_v1';

function loadProgress(): Record<number, LevelProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<WorldScene | null>(null);

  const [screen, setScreen] = useState<GameScreen>('title');
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [blocks, setBlocks] = useState<VoxelBlock[]>(() =>
    LEVELS[0].blueprintBlocks.map((b, idx) => ({
      id: `showcase-${idx}`,
      ...b,
    }))
  );
  const [undoStack, setUndoStack] = useState<VoxelBlock[][]>([]);

  const [activeTool, setActiveTool] = useState<ActiveTool>('build');
  const [activeMaterial, setActiveMaterial] = useState<MaterialId>('concrete');
  const [dockTab, setDockTab] = useState<DockTab>('build');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [showStressView, setShowStressView] = useState(false);
  const [showBlueprint, setShowBlueprint] = useState(true);
  const [muted, setMuted] = useState(false);

  const [weather, setWeather] = useState<WeatherState>({
    earthquake: 0,
    windSpeed: 15,
    rainIntensity: 0,
    snowLoad: 0,
  });

  const [isSimulating, setIsSimulating] = useState(false);
  const [progress, setProgress] = useState<Record<number, LevelProgress>>(
    loadProgress
  );

  // Mascot voice bubble state
  const [mascotMsg, setMascotMsg] = useState<string>('');
  const [mascotVisible, setMascotVisible] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const introducedMaterialsRef = useRef<Set<MaterialId>>(new Set());
  const lastCoachAlertRef = useRef<string>('');

  // Modals
  const [levelsModalOpen, setLevelsModalOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [testModal, setTestModal] = useState<{
    open: boolean;
    passed: boolean;
    stars: number;
    reasonAr: string;
  }>({ open: false, passed: false, stars: 0, reasonAr: '' });

  const currentLevel = useMemo(
    () => LEVELS.find((l) => l.id === currentLevelId) ?? LEVELS[0],
    [currentLevelId]
  );

  // Real-time structural stress solver
  const safetyReport = useMemo(
    () => analyzeStructure(blocks, weather),
    [blocks, weather]
  );

  // Refs for stable event callbacks inside Three.js WorldScene
  const activeMaterialRef = useRef(activeMaterial);
  activeMaterialRef.current = activeMaterial;
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;
  const isSimulatingRef = useRef(isSimulating);
  isSimulatingRef.current = isSimulating;

  const speakMessage = useCallback((msg: string, shouldSpeak = true) => {
    setMascotMsg(msg);
    setMascotVisible(true);
    if (shouldSpeak) {
      soundEngine.playTipChime();
      soundEngine.speakArabic(msg);
    }
  }, []);

  useEffect(() => {
    return soundEngine.onSpeakingChange(setIsSpeaking);
  }, []);

  // Reactive virtual assistant coaching when player creates an unsafe/floating state
  useEffect(() => {
    if (screen !== 'playing' || isSimulating || blocks.length === 0) return;

    if (safetyReport.floatingBlocks > 0) {
      const tag = 'floating';
      if (lastCoachAlertRef.current !== tag) {
        lastCoachAlertRef.current = tag;
        speakMessage(
          'أوبس! هناك مكعبات طائرة في الهواء! الجاذبية تسحب كل شيء للأسفل، أوصلها بالأرض بعمود قوي.',
          true
        );
      }
      return;
    }

    if (safetyReport.grade === 'F' && safetyReport.playfulTipsAr[0]) {
      const tag = `danger-${safetyReport.playfulTipsAr[0]}`;
      if (lastCoachAlertRef.current !== tag) {
        lastCoachAlertRef.current = tag;
        speakMessage(safetyReport.playfulTipsAr[0], true);
      }
      return;
    }

    if (safetyReport.grade === 'A+' || safetyReport.grade === 'A') {
      lastCoachAlertRef.current = '';
    }
  }, [blocks.length, isSimulating, safetyReport, screen, speakMessage]);

  const handlePlaceBlock = useCallback((x: number, y: number, z: number) => {
    if (isSimulatingRef.current) return;
    const mat = activeMaterialRef.current;
    const prev = blocksRef.current;
    const key = voxelKey(x, y, z);
    if (prev.some((b) => voxelKey(b.x, b.y, b.z) === key)) return;

    setUndoStack((u) => [...u.slice(-24), prev]);
    const nextBlock: VoxelBlock = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x,
      y,
      z,
      material: mat,
    };
    setBlocks([...prev, nextBlock]);
    soundEngine.playPlace(mat);
  }, []);

  const handleRemoveBlock = useCallback((x: number, y: number, z: number) => {
    if (isSimulatingRef.current) return;
    const prev = blocksRef.current;
    const key = voxelKey(x, y, z);
    const exists = prev.some((b) => voxelKey(b.x, b.y, b.z) === key);
    if (!exists) return;

    setUndoStack((u) => [...u.slice(-24), prev]);
    setBlocks(prev.filter((b) => voxelKey(b.x, b.y, b.z) !== key));
    soundEngine.playRemove();
  }, []);

  // Initialize Three.js WorldScene once in isolated container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const world = new WorldScene(container, {
      onPlaceBlock: handlePlaceBlock,
      onRemoveBlock: handleRemoveBlock,
    });
    sceneRef.current = world;

    return () => {
      world.dispose();
      sceneRef.current = null;
    };
  }, [handlePlaceBlock, handleRemoveBlock]);

  // Sync React state -> Three.js WorldScene without re-creating canvas
  useEffect(() => {
    sceneRef.current?.syncBlocks(blocks);
  }, [blocks]);

  useEffect(() => {
    sceneRef.current?.setTitleMode(screen === 'title');
  }, [screen]);

  useEffect(() => {
    sceneRef.current?.setTool(activeTool);
  }, [activeTool]);

  useEffect(() => {
    sceneRef.current?.setMaterial(activeMaterial);
  }, [activeMaterial]);

  useEffect(() => {
    sceneRef.current?.setShowStressView(showStressView);
  }, [showStressView]);

  useEffect(() => {
    sceneRef.current?.setShowBlueprint(showBlueprint);
  }, [showBlueprint]);

  useEffect(() => {
    sceneRef.current?.setWeather(weather);
  }, [weather]);

  useEffect(() => {
    sceneRef.current?.setSafetyReport(safetyReport);
  }, [safetyReport]);

  useEffect(() => {
    sceneRef.current?.setBlueprint(currentLevel.blueprintBlocks);
  }, [currentLevel]);

  // Load a specific level
  const loadLevel = useCallback(
    (levelId: number, enterPlay = true) => {
      const lvl = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
      setCurrentLevelId(lvl.id);
      setUndoStack([]);
      setBlocks(
        lvl.starterBlocks.map((b, idx) => ({
          id: `starter-${lvl.id}-${idx}`,
          ...b,
        }))
      );
      setWeather({
        earthquake: 0,
        windSpeed: 15,
        rainIntensity: 0,
        snowLoad: 0,
      });
      setShowStressView(false);
      setShowBlueprint(lvl.blueprintBlocks.length > 0);
      setIsSimulating(false);
      setTestModal((m) => ({ ...m, open: false }));
      if (enterPlay) {
        setScreen('playing');
      }
      speakMessage(lvl.engineerVoiceAr, true);
    },
    [speakMessage]
  );

  const handleStartFromTitle = useCallback(() => {
    loadLevel(currentLevelId, true);
  }, [currentLevelId, loadLevel]);

  // Material selection with playful educational voice tip on first pick
  const handleSelectMaterial = useCallback(
    (matId: MaterialId) => {
      setActiveMaterial(matId);
      setActiveTool('build');
      if (!introducedMaterialsRef.current.has(matId)) {
        introducedMaterialsRef.current.add(matId);
        speakMessage(MATERIALS[matId].voiceIntroAr, true);
      }
    },
    [speakMessage]
  );

  const handleApplyBlueprint = useCallback(() => {
    if (isSimulating || currentLevel.blueprintBlocks.length === 0) return;
    setUndoStack((u) => [...u.slice(-24), blocks]);
    setBlocks(
      currentLevel.blueprintBlocks.map((b, idx) => ({
        id: `bp-${currentLevel.id}-${idx}-${Date.now()}`,
        ...b,
      }))
    );
    soundEngine.playPlace('steel');
    speakMessage(
      'رائع! تم تطبيق القالب التعليمي بنجاح. يمكنك تعديله أو الضغط على "ابدأ اختبار الأمان!" الآن.',
      true
    );
  }, [blocks, currentLevel, isSimulating, speakMessage]);

  const handleUndo = useCallback(() => {
    if (isSimulating || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setBlocks(prev);
    soundEngine.playRemove();
  }, [isSimulating, undoStack]);

  const handleClear = useCallback(() => {
    if (isSimulating || blocks.length === 0) return;
    setUndoStack((u) => [...u.slice(-24), blocks]);
    setBlocks([]);
    soundEngine.playRemove();
  }, [blocks, isSimulating]);

  // Live 3D Environmental & Earthquake Stress Simulation
  const simTimerRef = useRef<number | null>(null);

  const handleRunSafetyTest = useCallback(() => {
    if (isSimulating || blocks.length === 0) return;

    const testWeather = currentLevel.isSandbox
      ? weather
      : currentLevel.goal.testWeather;

    setWeather(testWeather);
    setShowStressView(true);
    setIsSimulating(true);
    sceneRef.current?.setSimulating(true);

    if (testWeather.earthquake >= 2.0) {
      soundEngine.startRumble(testWeather.earthquake / 8.0);
    }

    speakMessage(
      currentLevel.isSandbox
        ? 'بدأ اختبار الطقس والزلزال! راقب ألوان الإجهاد على المبنى.'
        : 'بدأ اختبار الأمان الآن! لنرَ كيف يصمد تصميمك أمام الطبيعة!',
      true
    );

    if (simTimerRef.current) {
      window.clearTimeout(simTimerRef.current);
    }

    simTimerRef.current = window.setTimeout(() => {
      soundEngine.stopRumble();
      sceneRef.current?.setSimulating(false);
      setIsSimulating(false);

      const finalReport = analyzeStructure(blocksRef.current, testWeather);

      // Collapse overloaded/floating blocks visually!
      if (finalReport.failedKeys.length > 0) {
        sceneRef.current?.triggerCollapseDebris(finalReport.failedKeys);
        soundEngine.playCollapse();
        const failedSet = new Set(finalReport.failedKeys);
        setBlocks((curr) =>
          curr.filter((b) => !failedSet.has(voxelKey(b.x, b.y, b.z)))
        );
      }

      // Evaluate level criteria
      const goal = currentLevel.goal;
      const missing: string[] = [];
      if (finalReport.totalBlocks < goal.minBlocks) {
        missing.push(
          `تحتاج إلى ${goal.minBlocks} مكعب على الأقل (الحالي ${finalReport.totalBlocks})`
        );
      }
      if (finalReport.maxHeight < goal.minHeight) {
        missing.push(
          `تحتاج ارتفاع ${goal.minHeight} طوابق على الأقل (الحالي ${finalReport.maxHeight})`
        );
      }
      if (goal.minSpan && finalReport.maxSpan < goal.minSpan) {
        missing.push(
          `تحتاج امتداداً أفقياً ${goal.minSpan} مكعبات على الأقل`
        );
      }
      if (goal.requiredMaterials) {
        for (const reqMat of goal.requiredMaterials) {
          if (!blocksRef.current.some((b) => b.material === reqMat)) {
            missing.push(`استخدم مادة "${MATERIALS[reqMat].nameAr}" في بنائك`);
          }
        }
      }
      if (finalReport.failedKeys.length > 0) {
        missing.push('انهارت بعض المكعبات الضعيفة أو الطائرة أثناء الاختبار');
      } else if (finalReport.safetyScore < goal.minSafetyScore) {
        missing.push(
          `درجة الأمان ${finalReport.safetyScore}% أقل من المطلوب (${goal.minSafetyScore}%)`
        );
      }

      const passed = missing.length === 0;
      const stars = !passed
        ? 0
        : finalReport.safetyScore >= 90
          ? 3
          : finalReport.safetyScore >= 80
            ? 2
            : 1;

      if (passed) {
        soundEngine.playVictory();
        speakMessage(currentLevel.successVoiceAr, true);
        setProgress((prev) => {
          const existing = prev[currentLevel.id];
          const updated: Record<number, LevelProgress> = {
            ...prev,
            [currentLevel.id]: {
              completed: true,
              stars: Math.max(existing?.stars ?? 0, stars),
              bestScore: Math.max(
                existing?.bestScore ?? 0,
                finalReport.safetyScore
              ),
            },
          };
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore storage errors
          }
          return updated;
        });
      } else {
        soundEngine.playWarning();
        speakMessage(
          `انتبه يا مهندس! ${missing[0]}. يمكنك الضغط على إصلاح وتقوية نقاط الضعف!`,
          true
        );
      }

      setTestModal({
        open: true,
        passed,
        stars,
        reasonAr: passed
          ? currentLevel.successVoiceAr
          : missing.join(' · '),
      });
    }, 3200);
  }, [blocks.length, currentLevel, isSimulating, speakMessage, weather]);

  useEffect(() => {
    return () => {
      if (simTimerRef.current) window.clearTimeout(simTimerRef.current);
      soundEngine.stopRumble();
    };
  }, []);

  // Auto-Repair / Strengthen Weak Spots for kids
  const handleAutoRepair = useCallback(() => {
    setUndoStack((u) => [...u.slice(-24), blocks]);
    const reportNow = analyzeStructure(blocks, weather);
    const repaired: VoxelBlock[] = [];

    for (const b of blocks) {
      const k = voxelKey(b.x, b.y, b.z);
      const res = reportNow.blockResults[k];
      if (!res) {
        repaired.push(b);
        continue;
      }
      if (res.cause === 'unsupported') {
        // Remove floating blocks
        continue;
      }
      let nextMat = b.material;
      if (res.status === 'critical' || res.status === 'failed' || res.status === 'caution') {
        if (res.cause === 'seismic' || res.cause === 'wind') {
          nextMat = 'brace';
        } else if (res.cause === 'bending') {
          nextMat = 'steel';
        } else if (b.y === 0) {
          nextMat = 'concrete';
        } else {
          nextMat = 'steel';
        }
      }
      repaired.push({ ...b, material: nextMat });
    }

    setBlocks(repaired);
    setTestModal((m) => ({ ...m, open: false }));
    soundEngine.playPlace('brace');
    speakMessage(
      'تم تدعيم نقاط الضعف بالفولاذ والدعامات القطرية! جرّب اختبار الأمان مرة أخرى!',
      true
    );
  }, [blocks, speakMessage, weather]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartFromTitle();
        }
        return;
      }
      if (e.key === 'h' || e.key === 'H' || e.key === 'ا') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'x' || e.key === 'X') {
        setShowStressView((s) => !s);
      } else if (e.key === 'e' || e.key === 'E') {
        setActiveTool((t) => (t === 'erase' ? 'build' : 'erase'));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key >= '1' && e.key <= '6') {
        const idx = parseInt(e.key, 10) - 1;
        if (MATERIAL_LIST[idx]) {
          handleSelectMaterial(MATERIAL_LIST[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectMaterial, handleStartFromTitle, handleUndo, screen]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const hasNextLevel = currentLevelId < LEVELS.length;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {/* Title Screen Overlay */}
      {screen === 'title' && (
        <TitleScreen
          onStart={handleStartFromTitle}
          onOpenLevels={() => setLevelsModalOpen(true)}
        />
      )}

      {/* Active Playing HUD & Collapsible Bottom Dock */}
      {screen === 'playing' && (
        <>
          <TopHud
            level={currentLevel}
            report={safetyReport}
            showStressView={showStressView}
            onToggleStressView={() => setShowStressView((s) => !s)}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenLevels={() => setLevelsModalOpen(true)}
            onOpenHelp={() => setHelpModalOpen(true)}
          />

          <EngineerMascot
            message={mascotMsg}
            visible={mascotVisible}
            isSpeaking={isSpeaking}
            mood={
              safetyReport.totalBlocks > 0 &&
              (safetyReport.grade === 'F' ||
                safetyReport.failedKeys.length > 0 ||
                safetyReport.safetyScore < 45)
                ? 'danger'
                : safetyReport.totalBlocks > 0 &&
                    (safetyReport.grade === 'C' ||
                      safetyReport.criticalCount > 0 ||
                      safetyReport.cautionCount > 0)
                  ? 'caution'
                  : 'happy'
            }
            onReplayVoice={() => soundEngine.speakArabic(mascotMsg)}
            onStopVoice={() => soundEngine.stopSpeaking()}
            onSelectLesson={(lesson: PhysicsLesson) =>
              speakMessage(lesson.voiceTextAr, true)
            }
            onDismiss={() => setMascotVisible(false)}
            onReopen={() => {
              setMascotVisible(true);
              if (!mascotMsg) {
                speakMessage(PHYSICS_LESSONS[0].voiceTextAr, true);
              }
            }}
          />

          <BottomDock
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((c) => !c)}
            activeTab={dockTab}
            onTabChange={setDockTab}
            activeTool={activeTool}
            onToolChange={setActiveTool}
            activeMaterial={activeMaterial}
            onMaterialChange={handleSelectMaterial}
            showBlueprint={showBlueprint}
            onToggleBlueprint={() => setShowBlueprint((s) => !s)}
            onApplyBlueprint={handleApplyBlueprint}
            onUndo={handleUndo}
            onClear={handleClear}
            canUndo={undoStack.length > 0 && !isSimulating}
            level={currentLevel}
            weather={weather}
            onWeatherChange={setWeather}
            isSimulating={isSimulating}
            onRunSafetyTest={handleRunSafetyTest}
            onCameraPreset={(p) => sceneRef.current?.setCameraPreset(p)}
            report={safetyReport}
          />
        </>
      )}

      {/* Modals */}
      <LevelSelectModal
        open={levelsModalOpen}
        currentLevelId={currentLevelId}
        progress={progress}
        onSelectLevel={(id) => loadLevel(id, true)}
        onClose={() => setLevelsModalOpen(false)}
      />

      <TestResultModal
        result={testModal}
        level={currentLevel}
        report={safetyReport}
        hasNextLevel={hasNextLevel}
        onNextLevel={() => loadLevel(currentLevelId + 1, true)}
        onAutoRepair={handleAutoRepair}
        onClose={() => setTestModal((m) => ({ ...m, open: false }))}
        onReplayVoice={() => soundEngine.speakArabic(testModal.reasonAr)}
      />

      <HelpGuideModal
        open={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
      />
    </div>
  );
}
