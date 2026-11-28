import { MATERIALS } from '../data/materials';
import {
  BlockStressResult,
  SafetyReport,
  StressCause,
  StressStatus,
  VoxelBlock,
  WeatherState,
} from '../types/game';

export function voxelKey(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

export function analyzeStructure(
  blocks: VoxelBlock[],
  weather: WeatherState
): SafetyReport {
  if (blocks.length === 0) {
    return {
      totalBlocks: 0,
      anchoredBlocks: 0,
      floatingBlocks: 0,
      maxHeight: 0,
      maxSpan: 0,
      safetyScore: 100,
      safetyFactor: 3.0,
      grade: 'A+',
      gradeLabelAr: 'جاهز للبناء',
      maxStressRatio: 0,
      maxCompressionMPa: 0,
      seismicRating: 100,
      windRating: 100,
      stabilityBalance: 100,
      criticalCount: 0,
      cautionCount: 0,
      failedKeys: [],
      blockResults: {},
      recommendationsAr: ['ابدأ بوضع مكعبات الأساس الخرساني على شبكة الأرض.'],
      playfulTipsAr: [
        'ضع أول مكعب خرساني على الأرض ليكون قدم المبنى القوية!',
      ],
      simpleStatusAr: 'جاهز للبناء',
      isCollapsed: false,
    };
  }

  const blockMap = new Map<string, VoxelBlock>();
  for (const b of blocks) {
    blockMap.set(voxelKey(b.x, b.y, b.z), b);
  }

  // 1. BFS from y === 0 to find anchored blocks
  const anchored = new Set<string>();
  const queue: VoxelBlock[] = [];
  for (const b of blocks) {
    if (b.y === 0) {
      const k = voxelKey(b.x, b.y, b.z);
      anchored.add(k);
      queue.push(b);
    }
  }

  const dirs = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dx, dy, dz] of dirs) {
      const nk = voxelKey(cur.x + dx, cur.y + dy, cur.z + dz);
      if (!anchored.has(nk) && blockMap.has(nk)) {
        anchored.add(nk);
        queue.push(blockMap.get(nk)!);
      }
    }
  }

  // 2. Identify vertical columns (continuous vertical stack down to y = 0)
  const isColumnSupported = new Set<string>();
  for (let x = 0; x < 10; x++) {
    for (let z = 0; z < 10; z++) {
      for (let y = 0; y < 8; y++) {
        const k = voxelKey(x, y, z);
        if (!blockMap.has(k)) break;
        isColumnSupported.add(k);
      }
    }
  }

  // 3. Multi-source BFS to compute horizontal distance to nearest vertical column
  const colDist = new Map<string, number>();
  const colQueue: VoxelBlock[] = [];
  for (const b of blocks) {
    const k = voxelKey(b.x, b.y, b.z);
    if (isColumnSupported.has(k)) {
      colDist.set(k, 0);
      colQueue.push(b);
    }
  }
  head = 0;
  while (head < colQueue.length) {
    const cur = colQueue[head++];
    const curD = colDist.get(voxelKey(cur.x, cur.y, cur.z))!;
    // Check horizontal and upward neighbors
    const stepDirs = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 0, 1],
      [0, 0, -1],
      [0, 1, 0],
      [0, -1, 0],
    ];
    for (const [dx, dy, dz] of stepDirs) {
      const nk = voxelKey(cur.x + dx, cur.y + dy, cur.z + dz);
      if (blockMap.has(nk) && anchored.has(nk)) {
        const nextD = curD + (dy === 0 ? 1 : 0.25);
        if (!colDist.has(nk) || nextD < colDist.get(nk)!) {
          colDist.set(nk, nextD);
          colQueue.push(blockMap.get(nk)!);
        }
      }
    }
  }

  // Helper to check if a hanging/bridging block has support on BOTH sides (arch/bridge vs cantilever)
  const isDoublySupportedSpan = (b: VoxelBlock): boolean => {
    // Check along X axis
    let hasLeftSupport = false;
    for (let lx = b.x - 1; lx >= 0; lx--) {
      const lk = voxelKey(lx, b.y, b.z);
      if (!blockMap.has(lk)) break;
      if (isColumnSupported.has(lk) || blockMap.has(voxelKey(lx, b.y - 1, b.z))) {
        hasLeftSupport = true;
        break;
      }
    }
    let hasRightSupport = false;
    for (let rx = b.x + 1; rx < 10; rx++) {
      const rk = voxelKey(rx, b.y, b.z);
      if (!blockMap.has(rk)) break;
      if (isColumnSupported.has(rk) || blockMap.has(voxelKey(rx, b.y - 1, b.z))) {
        hasRightSupport = true;
        break;
      }
    }
    if (hasLeftSupport && hasRightSupport) return true;

    // Check along Z axis
    let hasBackSupport = false;
    for (let bz = b.z - 1; bz >= 0; bz--) {
      const bk = voxelKey(b.x, b.y, bz);
      if (!blockMap.has(bk)) break;
      if (isColumnSupported.has(bk) || blockMap.has(voxelKey(b.x, b.y - 1, bz))) {
        hasBackSupport = true;
        break;
      }
    }
    let hasFrontSupport = false;
    for (let fz = b.z + 1; fz < 10; fz++) {
      const fk = voxelKey(b.x, b.y, fz);
      if (!blockMap.has(fk)) break;
      if (isColumnSupported.has(fk) || blockMap.has(voxelKey(b.x, b.y - 1, fz))) {
        hasFrontSupport = true;
        break;
      }
    }
    return hasBackSupport && hasFrontSupport;
  };

  // 4. Gravity & Snow Load top-down accumulation
  const carriedLoad = new Map<string, number>();
  for (const b of blocks) {
    const mat = MATERIALS[b.material];
    const hasTop = blockMap.has(voxelKey(b.x, b.y + 1, b.z));
    const snowOnTop = hasTop ? 0 : (weather.snowLoad / 100) * 3.6;
    carriedLoad.set(voxelKey(b.x, b.y, b.z), mat.density + snowOnTop);
  }

  // Sort top-down by y descending, then by colDist descending (outermost spans push inward)
  const topDown = [...blocks].sort((a, b) => {
    if (b.y !== a.y) return b.y - a.y;
    const da = colDist.get(voxelKey(a.x, a.y, a.z)) ?? 99;
    const db = colDist.get(voxelKey(b.x, b.y, b.z)) ?? 99;
    return db - da;
  });

  for (const b of topDown) {
    const k = voxelKey(b.x, b.y, b.z);
    if (!anchored.has(k) || b.y === 0) continue;
    const load = carriedLoad.get(k) ?? 0;
    const belowKey = voxelKey(b.x, b.y - 1, b.z);

    if (blockMap.has(belowKey)) {
      const belowBlock = blockMap.get(belowKey)!;
      // If a rigid beam/slab sits above a glass window and has horizontal frame neighbors,
      // 70% of gravity load routes through the structural frame instead of crushing the glass pane.
      if (belowBlock.material === 'glass' && b.material !== 'glass') {
        const horizDirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        const frameNeighbors: string[] = [];
        for (const [dx, dz] of horizDirs) {
          const nk = voxelKey(b.x + dx, b.y, b.z + dz);
          const nb = blockMap.get(nk);
          if (nb && nb.material !== 'glass' && (colDist.get(nk) ?? 99) <= (colDist.get(k) ?? 99)) {
            frameNeighbors.push(nk);
          }
        }
        if (frameNeighbors.length > 0) {
          const shareToFrame = (load * 0.72) / frameNeighbors.length;
          for (const fk of frameNeighbors) {
            carriedLoad.set(fk, (carriedLoad.get(fk) ?? 0) + shareToFrame);
          }
          carriedLoad.set(belowKey, (carriedLoad.get(belowKey) ?? 0) + load * 0.28);
        } else {
          carriedLoad.set(belowKey, (carriedLoad.get(belowKey) ?? 0) + load);
        }
      } else {
        carriedLoad.set(belowKey, (carriedLoad.get(belowKey) ?? 0) + load);
      }
    } else {
      // Distribute load to horizontal neighbors closer to support column
      const myDist = colDist.get(k) ?? 99;
      const horizDirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      const targets: string[] = [];
      for (const [dx, dz] of horizDirs) {
        const nk = voxelKey(b.x + dx, b.y, b.z + dz);
        if (blockMap.has(nk) && (colDist.get(nk) ?? 99) < myDist) {
          targets.push(nk);
        }
      }
      if (targets.length > 0) {
        const share = load / targets.length;
        for (const tk of targets) {
          carriedLoad.set(tk, (carriedLoad.get(tk) ?? 0) + share);
        }
      }
    }
  }

  // 5. Center of Mass & Foundation Footprint Stability
  let totalMass = 0;
  let sumX = 0;
  let sumZ = 0;
  let minBaseX = 9;
  let maxBaseX = 0;
  let minBaseZ = 9;
  let maxBaseZ = 0;
  let minAllX = 9;
  let maxAllX = 0;
  let minAllZ = 9;
  let maxAllZ = 0;
  let maxHeight = 0;

  for (const b of blocks) {
    const mat = MATERIALS[b.material];
    totalMass += mat.density;
    sumX += b.x * mat.density;
    sumZ += b.z * mat.density;
    if (b.y + 1 > maxHeight) maxHeight = b.y + 1;
    if (b.x < minAllX) minAllX = b.x;
    if (b.x > maxAllX) maxAllX = b.x;
    if (b.z < minAllZ) minAllZ = b.z;
    if (b.z > maxAllZ) maxAllZ = b.z;
    if (b.y === 0) {
      if (b.x < minBaseX) minBaseX = b.x;
      if (b.x > maxBaseX) maxBaseX = b.x;
      if (b.z < minBaseZ) minBaseZ = b.z;
      if (b.z > maxBaseZ) maxBaseZ = b.z;
    }
  }

  let stabilityBalance = 100;
  let overhangPenalty = 0;
  if (totalMass > 0 && anchored.size > 0) {
    const comX = sumX / totalMass;
    const comZ = sumZ / totalMass;
    const baseCenterX = (minBaseX + maxBaseX) / 2;
    const baseCenterZ = (minBaseZ + maxBaseZ) / 2;
    const baseHalfW = Math.max(0.5, (maxBaseX - minBaseX) / 2 + 0.5);
    const baseHalfD = Math.max(0.5, (maxBaseZ - minBaseZ) / 2 + 0.5);
    const offX = Math.abs(comX - baseCenterX) / baseHalfW;
    const offZ = Math.abs(comZ - baseCenterZ) / baseHalfD;
    const ecc = Math.max(offX, offZ);
    stabilityBalance = Math.max(0, Math.round(100 - Math.max(0, ecc - 0.15) * 85));
    if (ecc > 0.85) {
      overhangPenalty = (ecc - 0.85) * 0.65;
    }
  } else if (anchored.size === 0) {
    stabilityBalance = 0;
  }

  // Compute maxSpan for bridge/span missions
  const maxSpan = Math.max(maxAllX - minAllX + 1, maxAllZ - minAllZ + 1);

  // 6. Per-block Stress Calculation
  const blockResults: Record<string, BlockStressResult> = {};
  const failedKeys: string[] = [];
  let maxStressRatio = 0;
  let maxCompressionMPa = 0;
  let criticalCount = 0;
  let cautionCount = 0;
  let floatingBlocks = 0;

  let totalSeismicMargin = 0;
  let totalWindMargin = 0;

  // Precompute local bracing factor for every block (boosted by nearby braces & steel)
  const getBracingMultiplier = (b: VoxelBlock): number => {
    let bonus = 1.0;
    // Check 5x3x5 neighborhood for braces or steel frames
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -2; dz <= 2; dz++) {
          const dist = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
          if (dist === 0 || dist > 3) continue;
          const nb = blockMap.get(voxelKey(b.x + dx, b.y + dy, b.z + dz));
          if (nb) {
            const nMat = MATERIALS[nb.material];
            const weight = dist === 1 ? 1.0 : dist === 2 ? 0.55 : 0.25;
            bonus += nMat.bracingBonus * weight;
          }
        }
      }
    }
    return Math.min(3.6, bonus);
  };

  for (const b of blocks) {
    const k = voxelKey(b.x, b.y, b.z);
    const mat = MATERIALS[b.material];

    if (!anchored.has(k)) {
      floatingBlocks++;
      const res: BlockStressResult = {
        key: k,
        x: b.x,
        y: b.y,
        z: b.z,
        material: b.material,
        stressRatio: 1.45,
        compressionLoad: 0,
        bendingMoment: 0,
        lateralLoad: 0,
        status: 'failed',
        cause: 'unsupported',
      };
      blockResults[k] = res;
      failedKeys.push(k);
      criticalCount++;
      maxStressRatio = Math.max(maxStressRatio, 1.45);
      continue;
    }

    const load = carriedLoad.get(k) ?? mat.density;
    const hasBelow = b.y === 0 || blockMap.has(voxelKey(b.x, b.y - 1, b.z));
    const hasTop = blockMap.has(voxelKey(b.x, b.y + 1, b.z));
    const snowOnly = hasTop ? 0 : (weather.snowLoad / 100) * 3.6;

    // A) Compression stress
    const compressionRatio = load / mat.compressionStrength;
    const mpa = load * 1.15;
    if (mpa > maxCompressionMPa) maxCompressionMPa = mpa;

    // B) Bending / Flexural stress (spans & cantilevers)
    let bendingRatio = 0;
    let bendingMoment = 0;
    if (!hasBelow) {
      const dist = colDist.get(k) ?? 1;
      const doublySupported = isDoublySupportedSpan(b);
      const spanFactor = doublySupported ? dist * 0.42 : dist * 1.05;
      bendingMoment = load * spanFactor * 2.1;
      // Adjacent horizontal connections help share moment
      let horizNeighbors = 0;
      if (blockMap.has(voxelKey(b.x + 1, b.y, b.z))) horizNeighbors++;
      if (blockMap.has(voxelKey(b.x - 1, b.y, b.z))) horizNeighbors++;
      if (blockMap.has(voxelKey(b.x, b.y, b.z + 1))) horizNeighbors++;
      if (blockMap.has(voxelKey(b.x, b.y, b.z - 1))) horizNeighbors++;
      const shareFactor = horizNeighbors >= 2 ? 0.85 : 1.0;
      bendingRatio = (bendingMoment * shareFactor) / mat.tensionStrength;
    }

    // C) Bracing & Redundancy
    const braceMult = getBracingMultiplier(b);

    // D) Wind Lateral Shear & Overturning
    const heightAbove = Math.max(1, maxHeight - b.y);
    const windNorm = weather.windSpeed / 100;
    const exposureFactor =
      !blockMap.has(voxelKey(b.x + 1, b.y, b.z)) ||
      !blockMap.has(voxelKey(b.x - 1, b.y, b.z)) ||
      !blockMap.has(voxelKey(b.x, b.y, b.z + 1)) ||
      !blockMap.has(voxelKey(b.x, b.y, b.z - 1))
        ? 1.0
        : 0.5;
    const windDemand =
      Math.pow(windNorm, 1.75) * (1.2 + heightAbove * 0.85) * exposureFactor * 1.45;
    const windRatio = windDemand / (mat.windResistance * braceMult);

    // E) Earthquake Seismic Base Shear
    const quakeNorm = weather.earthquake / 8.0;
    const modalWhip = 0.65 + (b.y / 7) * 0.42 + (heightAbove / 7) * 0.25;
    const seismicDemand =
      Math.pow(quakeNorm, 2.0) * (load * 0.62 + 2.8) * modalWhip * 2.05;
    const seismicCapacity =
      mat.windResistance * 0.95 * mat.seismicDuctility * braceMult;
    const seismicRatio = seismicDemand / seismicCapacity;

    // F) Rain ground saturation penalty on non-concrete ground blocks
    let rainFactor = 0;
    if (b.y === 0 && b.material !== 'concrete' && b.material !== 'steel' && weather.rainIntensity > 40) {
      rainFactor = ((weather.rainIntensity - 40) / 60) * 0.14;
    }

    // G) Snow bending contribution on roof spans
    const snowContribution =
      !hasTop && snowOnly > 0
        ? (snowOnly * (hasBelow ? 0.5 : 1.6)) / mat.compressionStrength
        : 0;

    // Combined stress ratio
    const combinedStress =
      Math.max(compressionRatio, bendingRatio) +
      seismicRatio * 0.72 +
      windRatio * 0.68 +
      rainFactor +
      overhangPenalty;

    // Identify dominant stress cause
    let cause: StressCause = 'nominal';
    const parts: { cause: StressCause; val: number }[] = [
      { cause: 'compression', val: compressionRatio },
      { cause: 'bending', val: bendingRatio },
      { cause: 'seismic', val: seismicRatio },
      { cause: 'wind', val: windRatio },
      { cause: 'snow', val: snowContribution },
    ];
    parts.sort((a, c) => c.val - a.val);
    if (combinedStress >= 0.42) {
      cause = parts[0].cause;
    }

    let status: StressStatus = 'safe';
    if (combinedStress >= 1.0) {
      status = 'failed';
      failedKeys.push(k);
      criticalCount++;
    } else if (combinedStress >= 0.76) {
      status = 'critical';
      criticalCount++;
    } else if (combinedStress >= 0.46) {
      status = 'caution';
      cautionCount++;
    }

    if (combinedStress > maxStressRatio) {
      maxStressRatio = combinedStress;
    }

    totalSeismicMargin += Math.max(0, 1 - seismicRatio);
    totalWindMargin += Math.max(0, 1 - windRatio);

    blockResults[k] = {
      key: k,
      x: b.x,
      y: b.y,
      z: b.z,
      material: b.material,
      stressRatio: combinedStress,
      compressionLoad: load,
      bendingMoment,
      lateralLoad: windDemand + seismicDemand,
      status,
      cause,
    };
  }

  const anchoredBlocks = blocks.length - floatingBlocks;
  const seismicRating = Math.round((totalSeismicMargin / blocks.length) * 100);
  const windRating = Math.round((totalWindMargin / blocks.length) * 100);

  // Overall Safety Score (0..100)
  const peakPenalty = Math.min(58, maxStressRatio * 42);
  const failPenalty = failedKeys.length * 14;
  const criticalPenalty = (criticalCount - failedKeys.length) * 4;
  const balancePenalty = Math.max(0, (100 - stabilityBalance) * 0.35);
  const rawScore = 100 - peakPenalty - failPenalty - criticalPenalty - balancePenalty;
  const safetyScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  const safetyFactor =
    maxStressRatio > 0.05 ? Number((1 / maxStressRatio).toFixed(2)) : 5.0;

  let grade: SafetyReport['grade'] = 'A+';
  let gradeLabelAr = 'ممتاز وآمن جداً';
  if (failedKeys.length > 0 || safetyScore < 45) {
    grade = 'F';
    gradeLabelAr = 'خطر انهيار!';
  } else if (safetyScore < 65) {
    grade = 'C';
    gradeLabelAr = 'يحتاج تدعيماً';
  } else if (safetyScore < 78) {
    grade = 'B';
    gradeLabelAr = 'جيد ومستقر';
  } else if (safetyScore < 90) {
    grade = 'A';
    gradeLabelAr = 'قوي وآمن';
  }

  // Actionable kid-friendly engineering recommendations
  const recs: string[] = [];
  if (floatingBlocks > 0) {
    recs.push('توجد مكعبات طائرة غير متصلة بالأرض! صلها بأعمدة تصل إلى الأساس.');
  }
  const hasCriticalCompression = Object.values(blockResults).some(
    (r) => r.status !== 'safe' && r.cause === 'compression'
  );
  const hasCriticalBending = Object.values(blockResults).some(
    (r) => r.status !== 'safe' && r.cause === 'bending'
  );
  const hasCriticalSeismic = Object.values(blockResults).some(
    (r) => r.status !== 'safe' && r.cause === 'seismic'
  );
  const hasCriticalWind = Object.values(blockResults).some(
    (r) => r.status !== 'safe' && r.cause === 'wind'
  );

  if (hasCriticalBending) {
    recs.push('الامتداد الأفقي ينحني! استبدل المكعبات الممتدة بالفولاذ أو أضف أعمدة داعمة.');
  }
  if (hasCriticalCompression) {
    recs.push('بعض المكعبات السفلية مضغوطة بشدة! استخدم الخرسانة أو الفولاذ في الطابق الأرضي.');
  }
  if (hasCriticalSeismic) {
    recs.push('المبنى يهتز بقوة في الزلزال! أضف "دعامات الزلازل القطرية" في الزوايا والجدران.');
  }
  if (hasCriticalWind) {
    recs.push('الرياح تضغط على البرج! أضف دعامات قطرية أو اربط الأعمدة بعوارض عرضية.');
  }
  if (stabilityBalance < 75) {
    recs.push('توازن المبنى مائل قليلاً! وزّع المكعبات بالتساوي فوق الأساسات.');
  }
  if (recs.length === 0) {
    recs.push('تصميم هندسي متوازن! توزيع الأحمال والصلابة ممتاز جداً.');
  }

  // Playful, kid-friendly physics tips paired with engineering advice
  const playfulTips: string[] = [];
  if (floatingBlocks > 0) {
    playfulTips.push(
      'قانون الجاذبية: لا شيء يسبح في الهواء! أوصل المكعبات الطائرة بالأرض بعمود قوي.'
    );
  }
  if (hasCriticalBending) {
    playfulTips.push(
      'سر الجسور: الجسر الطويل ينحني في الوسط! الفولاذ مثل العضلات القوية يتحمل الشد والانحناء.'
    );
  }
  if (hasCriticalCompression) {
    playfulTips.push(
      'ضغط الطوابق: الطابق السفلي يحمل كل المبنى فوق ظهره! استخدم الخرسانة أو الفولاذ في الأسفل.'
    );
  }
  if (hasCriticalSeismic || hasCriticalWind) {
    playfulTips.push(
      'حيلة المثلث الذكية: المثلث لا يتغير شكله أبداً! أضف دعامات الزلازل القطرية لتثبيت المبنى.'
    );
  }
  if (stabilityBalance < 75) {
    playfulTips.push(
      'توازن البهلوان: مركز الثقل مائل للجانب! وزّع المكعبات بالتساوي فوق الأساس حتى لا يميل البرج.'
    );
  }
  if (playfulTips.length === 0) {
    playfulTips.push(
      'أحسنت يا مهندس! القوى متوازنة تماماً مثل سلحفاة بدرع فولاذي متين!'
    );
  }

  const simpleStatusAr =
    failedKeys.length > 0 || safetyScore < 45
      ? 'خطر! المبنى يحتاج تدعيماً فورياً'
      : safetyScore < 68 || criticalCount > 0
        ? 'انتبه! هناك أجزاء تحتاج تقوية'
        : 'مبنى مستقر وآمن';

  return {
    totalBlocks: blocks.length,
    anchoredBlocks,
    floatingBlocks,
    maxHeight,
    maxSpan,
    safetyScore,
    safetyFactor,
    grade,
    gradeLabelAr,
    maxStressRatio,
    maxCompressionMPa: Number(maxCompressionMPa.toFixed(1)),
    seismicRating,
    windRating,
    stabilityBalance,
    criticalCount,
    cautionCount,
    failedKeys,
    blockResults,
    recommendationsAr: recs,
    playfulTipsAr: playfulTips,
    simpleStatusAr,
    isCollapsed: failedKeys.length > 0 && maxStressRatio >= 1.0,
  };
}
