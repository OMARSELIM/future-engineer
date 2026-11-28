export type MaterialId =
  | 'concrete'
  | 'timber'
  | 'steel'
  | 'brick'
  | 'glass'
  | 'brace';

export interface MaterialSpec {
  id: MaterialId;
  nameAr: string;
  shortNameAr: string;
  subtitleAr: string;
  kidTipAr: string;
  voiceIntroAr: string;
  colorHex: string;
  accentHex: string;
  // Structural engineering properties
  density: number; // relative mass unit (1.0 - 4.0)
  compressionStrength: number; // MPa-scaled capacity
  tensionStrength: number; // flexural / span capacity
  seismicDuctility: number; // 0.5 (brittle) to 2.2 (ductile/damped)
  windResistance: number; // resistance to lateral shear
  bracingBonus: number; // neighbor lateral stiffness boost
  isBracing?: boolean;
  isTranslucent?: boolean;
}

export interface VoxelBlock {
  id: string;
  x: number;
  y: number;
  z: number;
  material: MaterialId;
}

export type StressCause =
  | 'nominal'
  | 'compression'
  | 'bending'
  | 'seismic'
  | 'wind'
  | 'snow'
  | 'unsupported';

export type StressStatus = 'safe' | 'caution' | 'critical' | 'failed';

export interface BlockStressResult {
  key: string;
  x: number;
  y: number;
  z: number;
  material: MaterialId;
  stressRatio: number; // 0.0 to 1.5+ (1.0 = failure threshold)
  compressionLoad: number;
  bendingMoment: number;
  lateralLoad: number;
  status: StressStatus;
  cause: StressCause;
}

export interface SafetyReport {
  totalBlocks: number;
  anchoredBlocks: number;
  floatingBlocks: number;
  maxHeight: number;
  maxSpan: number;
  safetyScore: number; // 0 to 100
  safetyFactor: number; // e.g., 2.45x
  grade: 'A+' | 'A' | 'B' | 'C' | 'F';
  gradeLabelAr: string;
  maxStressRatio: number;
  maxCompressionMPa: number;
  seismicRating: number; // 0 to 100
  windRating: number; // 0 to 100
  stabilityBalance: number; // 0 to 100 (center of mass alignment)
  criticalCount: number;
  cautionCount: number;
  failedKeys: string[];
  blockResults: Record<string, BlockStressResult>;
  recommendationsAr: string[];
  playfulTipsAr: string[];
  simpleStatusAr: string;
  isCollapsed: boolean;
}

export interface WeatherState {
  earthquake: number; // 0.0 to 8.0 Richter
  windSpeed: number; // 0 to 140 km/h
  rainIntensity: number; // 0 to 100 %
  snowLoad: number; // 0 to 100 %
}

export interface BlueprintVoxel {
  x: number;
  y: number;
  z: number;
  material: MaterialId;
}

export interface LevelGoal {
  minBlocks: number;
  minHeight: number;
  minSpan?: number;
  minSafetyScore: number;
  requiredMaterials?: MaterialId[];
  testWeather: WeatherState;
}

export interface LevelConfig {
  id: number;
  titleAr: string;
  subtitleAr: string;
  badgeAr: string;
  missionDescAr: string;
  engineerVoiceAr: string;
  successVoiceAr: string;
  difficulty: 'مبتدئ' | 'متوسط' | 'مهندس محترف' | 'حر';
  goal: LevelGoal;
  blueprintBlocks: BlueprintVoxel[];
  starterBlocks: BlueprintVoxel[];
  isSandbox?: boolean;
}

export type GameScreen = 'title' | 'playing';

export type ActiveTool = 'build' | 'erase';

export type DockTab = 'build' | 'weather' | 'report';

export interface LevelProgress {
  completed: boolean;
  stars: number; // 1..3
  bestScore: number;
}
