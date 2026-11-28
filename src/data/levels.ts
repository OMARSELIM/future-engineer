import { BlueprintVoxel, LevelConfig } from '../types/game';

// Helper to build rectangular box outlines or slabs cleanly
function makeHouseBlueprint(): BlueprintVoxel[] {
  const blocks: BlueprintVoxel[] = [];
  // Foundation concrete corners & base (x: 3..6, z: 3..6)
  for (let x = 3; x <= 6; x++) {
    for (let z = 3; z <= 6; z++) {
      if (x === 3 || x === 6 || z === 3 || z === 6) {
        blocks.push({ x, y: 0, z, material: 'concrete' });
      }
    }
  }
  // Walls y=1 with glass window in front
  for (let x = 3; x <= 6; x++) {
    for (let z = 3; z <= 6; z++) {
      if (x === 3 || x === 6 || z === 3 || z === 6) {
        const isFrontDoor = z === 6 && x === 4;
        if (isFrontDoor) continue;
        const isWindow = (z === 6 && x === 5) || (x === 3 && z === 4);
        blocks.push({ x, y: 1, z, material: isWindow ? 'glass' : 'timber' });
      }
    }
  }
  // Roof slab y=2
  for (let x = 3; x <= 6; x++) {
    for (let z = 3; z <= 6; z++) {
      blocks.push({ x, y: 2, z, material: 'timber' });
    }
  }
  return blocks;
}

function makeBridgeBlueprint(): BlueprintVoxel[] {
  const blocks: BlueprintVoxel[] = [];
  // Left pier (x=1..2, z=4..5, y=0..1)
  for (let y = 0; y <= 1; y++) {
    for (let z = 4; z <= 5; z++) {
      blocks.push({ x: 1, y, z, material: 'concrete' });
      blocks.push({ x: 8, y, z, material: 'concrete' });
    }
  }
  // Steel bridge deck spanning x=1..8 at y=2
  for (let x = 1; x <= 8; x++) {
    for (let z = 4; z <= 5; z++) {
      blocks.push({ x, y: 2, z, material: 'steel' });
    }
  }
  // Side truss braces at piers
  blocks.push({ x: 2, y: 1, z: 4, material: 'brace' });
  blocks.push({ x: 2, y: 1, z: 5, material: 'brace' });
  blocks.push({ x: 7, y: 1, z: 4, material: 'brace' });
  blocks.push({ x: 7, y: 1, z: 5, material: 'brace' });
  return blocks;
}

function makeWindTowerBlueprint(): BlueprintVoxel[] {
  const blocks: BlueprintVoxel[] = [];
  // 3x3 base at center (3..6, 3..6), 5 stories high
  const corners = [
    [3, 3],
    [6, 3],
    [3, 6],
    [6, 6],
  ];
  for (let y = 0; y <= 4; y++) {
    for (const [x, z] of corners) {
      blocks.push({
        x,
        y,
        z,
        material: y <= 1 ? 'concrete' : 'steel',
      });
    }
    // Cross braces on floors 0, 1, 2, 4
    if (y === 0 || y === 1 || y === 2 || y === 4) {
      blocks.push({ x: 4, y, z: 3, material: 'brace' });
      blocks.push({ x: 5, y, z: 3, material: 'steel' });
      blocks.push({ x: 4, y, z: 6, material: 'steel' });
      blocks.push({ x: 5, y, z: 6, material: 'brace' });
      blocks.push({ x: 3, y, z: 4, material: 'brace' });
      blocks.push({ x: 6, y, z: 5, material: 'brace' });
    }
    // Floor ties at y=2 and y=4
    if (y === 2 || y === 4) {
      for (let x = 4; x <= 5; x++) {
        for (let z = 4; z <= 5; z++) {
          blocks.push({ x, y, z, material: 'steel' });
        }
      }
    }
  }
  return blocks;
}

function makeSnowCabinBlueprint(): BlueprintVoxel[] {
  const blocks: BlueprintVoxel[] = [];
  // Solid concrete perimeter x:3..6, z:3..6
  for (let x = 3; x <= 6; x++) {
    for (let z = 3; z <= 6; z++) {
      if (x === 3 || x === 6 || z === 3 || z === 6) {
        blocks.push({ x, y: 0, z, material: 'concrete' });
      }
    }
  }
  // Sturdy steel & brace walls y=1
  for (let x = 3; x <= 6; x++) {
    for (let z = 3; z <= 6; z++) {
      if (x === 3 || x === 6 || z === 3 || z === 6) {
        const isCorner = (x === 3 || x === 6) && (z === 3 || z === 6);
        blocks.push({
          x,
          y: 1,
          z,
          material: isCorner ? 'steel' : x === 4 && z === 3 ? 'brace' : 'steel',
        });
      }
    }
  }
  // Heavy snow-resistant steel roof deck y=2
  for (let x = 3; x <= 6; x++) {
    for (let z = 3; z <= 6; z++) {
      blocks.push({ x, y: 2, z, material: 'steel' });
    }
  }
  // Lightweight timber roof ridge y=3
  for (let x = 4; x <= 5; x++) {
    for (let z = 4; z <= 5; z++) {
      blocks.push({ x, y: 3, z, material: 'timber' });
    }
  }
  return blocks;
}

function makeQuakeSchoolBlueprint(): BlueprintVoxel[] {
  const blocks: BlueprintVoxel[] = [];
  // 5x4 footprint: x:2..6, z:3..6
  for (let y = 0; y <= 2; y++) {
    for (let x = 2; x <= 6; x++) {
      for (let z = 3; z <= 6; z++) {
        const isEdge = x === 2 || x === 6 || z === 3 || z === 6;
        const isCorner = (x === 2 || x === 6) && (z === 3 || z === 6);
        if (y === 0) {
          if (isEdge) {
            blocks.push({
              x,
              y,
              z,
              material: isCorner ? 'concrete' : x === 4 ? 'brace' : 'concrete',
            });
          }
        } else if (y === 1) {
          if (isEdge) {
            if (isCorner) {
              blocks.push({ x, y, z, material: 'steel' });
            } else if (z === 6 && (x === 3 || x === 5)) {
              blocks.push({ x, y, z, material: 'glass' });
            } else if (x === 2 && z === 4) {
              blocks.push({ x, y, z, material: 'brace' });
            } else if (x === 6 && z === 5) {
              blocks.push({ x, y, z, material: 'brace' });
            } else {
              blocks.push({ x, y, z, material: 'timber' });
            }
          }
        } else if (y === 2) {
          // Roof slab
          blocks.push({
            x,
            y,
            z,
            material: isEdge ? 'steel' : 'timber',
          });
        }
      }
    }
  }
  return blocks;
}

function makeSkyscraperBlueprint(): BlueprintVoxel[] {
  const blocks: BlueprintVoxel[] = [];
  const corners = [
    [3, 3],
    [6, 3],
    [3, 6],
    [6, 6],
  ];
  for (let y = 0; y <= 5; y++) {
    for (const [x, z] of corners) {
      blocks.push({
        x,
        y,
        z,
        material: 'steel',
      });
    }
    // Cross-bracing dampers & steel perimeter tie-beams
    if (y === 0 || y === 2 || y === 4) {
      blocks.push({ x: 4, y, z: 3, material: 'brace' });
      blocks.push({ x: 5, y, z: 3, material: 'steel' });
      blocks.push({ x: 4, y, z: 6, material: 'steel' });
      blocks.push({ x: 5, y, z: 6, material: 'brace' });
      blocks.push({ x: 3, y, z: 4, material: 'brace' });
      blocks.push({ x: 3, y, z: 5, material: 'steel' });
      blocks.push({ x: 6, y, z: 4, material: 'steel' });
      blocks.push({ x: 6, y, z: 5, material: 'brace' });
    } else {
      blocks.push({ x: 4, y, z: 3, material: 'steel' });
      blocks.push({ x: 5, y, z: 3, material: 'brace' });
      blocks.push({ x: 4, y, z: 6, material: 'brace' });
      blocks.push({ x: 5, y, z: 6, material: 'steel' });
      blocks.push({ x: 3, y, z: 4, material: 'steel' });
      blocks.push({ x: 6, y, z: 5, material: 'steel' });
      blocks.push({ x: 3, y, z: 5, material: 'brace' });
      blocks.push({ x: 6, y, z: 4, material: 'brace' });
    }
    // Interior lightweight timber floor slabs on y=1, 3, 5
    if (y === 1 || y === 3 || y === 5) {
      for (let x = 4; x <= 5; x++) {
        for (let z = 4; z <= 5; z++) {
          blocks.push({ x, y, z, material: 'timber' });
        }
      }
    }
  }
  return blocks;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    titleAr: 'بيت الحديقة الآمن',
    subtitleAr: 'تعلّم كيف تضع الأساسات الخرسانية والجدران الدافئة',
    badgeAr: 'المستوى 1',
    missionDescAr:
      'ابنِ بيتاً متيناً من 12 مكعب على الأقل بارتفاع 3 طوابق يتحمل المطر الخفيف والرياح.',
    engineerVoiceAr:
      'أهلاً بك يا مهندس المستقبل! في مهمتنا الأولى سنبني بيت الحديقة الآمن. ابدأ بالخرسانة في الأسفل، ثم الخشب والزجاج، ولا تنس تجربة المطر!',
    successVoiceAr:
      'عمل رائع يا بطل! بيتك صمد أمام المطر والرياح بأمان تام. أنت مستعد لمشروع الجسر القوي!',
    difficulty: 'مبتدئ',
    goal: {
      minBlocks: 12,
      minHeight: 3,
      minSafetyScore: 75,
      testWeather: {
        earthquake: 1.5,
        windSpeed: 35,
        rainIntensity: 65,
        snowLoad: 0,
      },
    },
    blueprintBlocks: makeHouseBlueprint(),
    starterBlocks: [
      { x: 3, y: 0, z: 3, material: 'concrete' },
      { x: 6, y: 0, z: 3, material: 'concrete' },
      { x: 3, y: 0, z: 6, material: 'concrete' },
      { x: 6, y: 0, z: 6, material: 'concrete' },
    ],
  },
  {
    id: 2,
    titleAr: 'الجسر الفولاذي العابر',
    subtitleAr: 'اختبر قوة الشد والانحناء عبر امتداد أفقي طويل',
    badgeAr: 'المستوى 2',
    missionDescAr:
      'اصنع جسراً يمتد أفقياً لمسافة 6 مكعبات على الأقل بارتفاع طابقين، باستخدام الفولاذ أو الدعامات.',
    engineerVoiceAr:
      'تحدي الجسور! عندما يمتد الجسر في الهواء ينحني من المنتصف. استخدم الفولاذ الإنشائي والدعامات القطرية عند الأعمدة لمنع الانكسار!',
    successVoiceAr:
      'مدهش! الجسر الفولاذي حمل وزنه بذكاء هندسي رائع ولم ينحنِ أمام الرياح!',
    difficulty: 'مبتدئ',
    goal: {
      minBlocks: 14,
      minHeight: 3,
      minSpan: 6,
      minSafetyScore: 72,
      requiredMaterials: ['steel'],
      testWeather: {
        earthquake: 2.5,
        windSpeed: 55,
        rainIntensity: 20,
        snowLoad: 0,
      },
    },
    blueprintBlocks: makeBridgeBlueprint(),
    starterBlocks: [
      { x: 1, y: 0, z: 4, material: 'concrete' },
      { x: 1, y: 0, z: 5, material: 'concrete' },
      { x: 8, y: 0, z: 4, material: 'concrete' },
      { x: 8, y: 0, z: 5, material: 'concrete' },
    ],
  },
  {
    id: 3,
    titleAr: 'برج الرياح العاتية',
    subtitleAr: 'صمّم برجاً شاهقاً يقاوم العواصف الهوائية الشديدة',
    badgeAr: 'المستوى 3',
    missionDescAr:
      'شيد برجاً بارتفاع 5 مكعبات على الأقل يصمد أمام رياح بسرعة 95 كم/س باستخدام الدعامات القطرية.',
    engineerVoiceAr:
      'الرياح القوية تدفع الأبراج العالية من الجوانب! أضف دعامات الزلازل القطرية في الزوايا ليتحمل البرج عاصفة بسرعة خمسة وتسعين كيلومتراً في الساعة!',
    successVoiceAr:
      'عبقري! المثلثات الهندسية في الدعامات جعلت برجك صامداً كالجبل في وجه العاصفة!',
    difficulty: 'متوسط',
    goal: {
      minBlocks: 18,
      minHeight: 5,
      minSafetyScore: 72,
      requiredMaterials: ['brace'],
      testWeather: {
        earthquake: 2.0,
        windSpeed: 95,
        rainIntensity: 50,
        snowLoad: 0,
      },
    },
    blueprintBlocks: makeWindTowerBlueprint(),
    starterBlocks: [
      { x: 3, y: 0, z: 3, material: 'concrete' },
      { x: 6, y: 0, z: 3, material: 'concrete' },
      { x: 3, y: 0, z: 6, material: 'concrete' },
      { x: 6, y: 0, z: 6, material: 'concrete' },
    ],
  },
  {
    id: 4,
    titleAr: 'كوخ القمة المثلجة',
    subtitleAr: 'تعلّم كيف يتحمل السقف أوزان الثلوج المتراكمة',
    badgeAr: 'المستوى 4',
    missionDescAr:
      'ابنِ كوخاً بسقف متين بارتفاع 3 طوابق (16 مكعب على الأقل) يتحمل ثلوجاً كثيفة بنسبة 90%.',
    engineerVoiceAr:
      'الثلج يبدو خفيفاً لكنه ثقيل جداً عندما يتراكم فوق السقف! تجنب وضع الزجاج في السقف، واستخدم الفولاذ أو الخشب المدعوم بالأعمدة.',
    successVoiceAr:
      'أحسنت! السقف الهندسي حمل وزن الثلوج الكثيفة بدون أي تشققات!',
    difficulty: 'متوسط',
    goal: {
      minBlocks: 16,
      minHeight: 3,
      minSafetyScore: 74,
      testWeather: {
        earthquake: 1.0,
        windSpeed: 65,
        rainIntensity: 0,
        snowLoad: 90,
      },
    },
    blueprintBlocks: makeSnowCabinBlueprint(),
    starterBlocks: [],
  },
  {
    id: 5,
    titleAr: 'مدرسة الأمان الزلزالي',
    subtitleAr: 'صمّم مبنى مقاوماً لزلزال قوي بقوة 6.5 ريختر',
    badgeAr: 'المستوى 5',
    missionDescAr:
      'أنشئ مبنى مدرسة من 20 مكعب على الأقل بارتفاع 3 طوابق يصمد أمام زلزال بقوة 6.5 ريختر!',
    engineerVoiceAr:
      'مهمة نبيلة! نريد بناء مدرسة آمنة للأطفال تصمد أمام زلزال بقوة ستة ونصف ريختر. استخدم الخرسانة للقاعدة والدعامات القطرية والخشب الخفيف أو الفولاذ في الأعلى!',
    successVoiceAr:
      'مبروك يا كبير المهندسين! المدرسة آمنة مئة بالمئة وصمدت أمام الزلزال العنيف!',
    difficulty: 'مهندس محترف',
    goal: {
      minBlocks: 20,
      minHeight: 3,
      minSafetyScore: 75,
      requiredMaterials: ['brace', 'concrete'],
      testWeather: {
        earthquake: 6.5,
        windSpeed: 40,
        rainIntensity: 15,
        snowLoad: 0,
      },
    },
    blueprintBlocks: makeQuakeSchoolBlueprint(),
    starterBlocks: [],
  },
  {
    id: 6,
    titleAr: 'ناطحات السحاب الكبرى',
    subtitleAr: 'الاختبار النهائي: ارتفاع 6 طوابق مع زلزال وعاصفة معاً',
    badgeAr: 'المستوى 6',
    missionDescAr:
      'شيّد ناطحة سحاب بارتفاع 6 طوابق (24 مكعب على الأقل) تجتاز زلزال 7.0 ريختر ورياح 110 كم/س!',
    engineerVoiceAr:
      'الاختبار النهائي للأبطال! ناطحة سحاب من ستة طوابق تواجه إعصاراً وزلزالاً في وقت واحد. اعتمد على الفولاذ والدعامات القطرية المتكررة في كل طابقين!',
    successVoiceAr:
      'تهانينا الحارة! لقد أصبحت مهندساً ومعمارياً بارعاً بامتياز. يمكنك الآن تجربة الوضع الحر!',
    difficulty: 'مهندس محترف',
    goal: {
      minBlocks: 24,
      minHeight: 6,
      minSafetyScore: 70,
      requiredMaterials: ['steel', 'brace'],
      testWeather: {
        earthquake: 7.0,
        windSpeed: 110,
        rainIntensity: 80,
        snowLoad: 25,
      },
    },
    blueprintBlocks: makeSkyscraperBlueprint(),
    starterBlocks: [],
  },
  {
    id: 7,
    titleAr: 'مختبر البناء الحر',
    subtitleAr: 'أطلق خيالك المعماري وجرّب أي طقس أو زلزال بحرية',
    badgeAr: 'وضع حر',
    missionDescAr:
      'ابنِ ما تشاء من القصور والجسور والأبراج، ثم اختبر إبداعك تحت أقسى العواصف والزلازل!',
    engineerVoiceAr:
      'مرحباً بك في المختبر الحر! هنا يمكنك بناء أي تصميم تحلم به واختبار صموده بأشعة الإجهاد والزلازل!',
    successVoiceAr: 'تصميم مبدع ومذهل!',
    difficulty: 'حر',
    isSandbox: true,
    goal: {
      minBlocks: 1,
      minHeight: 1,
      minSafetyScore: 60,
      testWeather: {
        earthquake: 0,
        windSpeed: 15,
        rainIntensity: 0,
        snowLoad: 0,
      },
    },
    blueprintBlocks: [],
    starterBlocks: [],
  },
];
