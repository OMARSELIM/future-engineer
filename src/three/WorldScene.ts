import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MATERIALS } from '../data/materials';
import {
  ActiveTool,
  BlueprintVoxel,
  MaterialId,
  SafetyReport,
  VoxelBlock,
  WeatherState,
} from '../types/game';
import {
  createBlockTexture,
  createContactShadowTexture,
  createGridPadTexture,
} from './proceduralTextures';

const GRID_SIZE = 10;
const MAX_HEIGHT = 8;

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _color = new THREE.Color();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();

interface BlockVisualEntry {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  tintMeshes: THREE.Mesh[];
  baseColors: THREE.Color[];
  snowCap: THREE.Mesh;
  block: VoxelBlock;
  spawnAnim: number; // 0..1 spring scale
}

interface DebrisPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

interface ParticlePiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface WorldSceneCallbacks {
  onPlaceBlock: (x: number, y: number, z: number) => void;
  onRemoveBlock: (x: number, y: number, z: number) => void;
  onHoverChange?: (coords: { x: number; y: number; z: number } | null) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class WorldScene {
  private container: HTMLElement;
  private callbacks: WorldSceneCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();

  // Lighting & Atmosphere
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;
  private skyDayColor = new THREE.Color('#cce7ff');
  private skyStormColor = new THREE.Color('#475569');
  private skySnowColor = new THREE.Color('#cbd5e1');
  private currentSkyColor = new THREE.Color('#cce7ff');

  // Groups
  private envGroup = new THREE.Group();
  private structurePivot = new THREE.Group(); // Shakes/sways during wind & quake
  private blocksGroup = new THREE.Group();
  private blueprintGroup = new THREE.Group();
  private trees: { group: THREE.Group; basePhase: number }[] = [];
  private clouds: { group: THREE.Group; speed: number; baseX: number }[] = [];

  // Shared Geometries & Materials
  private boxGeo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
  private hitGeo = new THREE.BoxGeometry(1, 1, 1);
  private snowCapGeo = new THREE.BoxGeometry(0.98, 0.14, 0.98);
  private snowCapMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.7,
    metalness: 0.0,
  });
  private materialCache = new Map<MaterialId, THREE.MeshStandardMaterial>();
  private braceAccentMat: THREE.MeshStandardMaterial;
  private steelDarkMat: THREE.MeshStandardMaterial;
  private hitMat = new THREE.MeshBasicMaterial({ visible: false });
  private texturesToDispose: THREE.Texture[] = [];

  // Ghost Preview
  private ghostMesh: THREE.Mesh;
  private ghostEdge: THREE.LineSegments;
  private ghostMat: THREE.MeshBasicMaterial;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private padCollider: THREE.Mesh;
  private pointerDownPos = { x: 0, y: 0, button: 0 };
  private isHoveringCanvas = false;
  private lastRaycastTime = 0;

  // Active state
  private blockVisuals = new Map<string, BlockVisualEntry>();
  private activeTool: ActiveTool = 'build';
  private activeMaterial: MaterialId = 'concrete';
  private showStressView = false;
  private showBlueprint = true;
  private isTitleMode = true;
  private isSimulating = false;
  private weather: WeatherState = {
    earthquake: 0,
    windSpeed: 15,
    rainIntensity: 0,
    snowLoad: 0,
  };
  private latestReport: SafetyReport | null = null;

  // Weather particle systems
  private rainPoints: THREE.Points;
  private rainPositions: Float32Array;
  private snowPoints: THREE.Points;
  private snowPositions: Float32Array;
  private windStreaks: THREE.Group;
  private windItems: { mesh: THREE.Mesh; speed: number }[] = [];

  // Debris & Particles
  private debris: DebrisPiece[] = [];
  private particles: ParticlePiece[] = [];
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);

  // Camera Preset Smooth Transition
  private camTransition: {
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  } = {
    active: false,
    targetPos: new THREE.Vector3(11, 8.5, 11),
    targetLook: new THREE.Vector3(0, 1.8, 0),
  };
  private cameraShakeIntensity = 0;

  // Loop handles
  private frameId = 0;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: WorldSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    // Renderer setup per Three.js skill
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = this.currentSkyColor;
    this.fog = new THREE.FogExp2('#cce7ff', 0.011);
    this.scene.fog = this.fog;

    // Mandatory studio environment map
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      45,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      200
    );
    this.camera.position.set(11.5, 8.8, 12.2);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 6;
    this.controls.maxDistance = 30;
    this.controls.target.set(0, 1.8, 0);
    this.controls.addEventListener('start', () => {
      this.camTransition.active = false;
    });

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#65a30d', 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fffbeb', 1.65);
    this.keyLight.position.set(14, 22, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 55;
    const d = 12;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.55);
    this.rimLight.position.set(-14, 10, -14);
    this.scene.add(this.rimLight);

    // Initialize Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const ids: MaterialId[] = [
      'concrete',
      'timber',
      'steel',
      'brick',
      'glass',
      'brace',
    ];
    for (const id of ids) {
      const tex = createBlockTexture(id, maxAniso);
      this.texturesToDispose.push(tex);
      const isGlass = id === 'glass';
      const isSteel = id === 'steel';
      const isBrace = id === 'brace';
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: isGlass ? 0.12 : isSteel ? 0.28 : isBrace ? 0.35 : 0.72,
        metalness: isSteel ? 0.78 : isBrace ? 0.45 : isGlass ? 0.1 : 0.06,
        transparent: isGlass,
        opacity: isGlass ? 0.62 : 1.0,
        depthWrite: !isGlass,
      });
      this.materialCache.set(id, mat);
    }

    this.braceAccentMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      roughness: 0.32,
      metalness: 0.65,
    });
    this.steelDarkMat = new THREE.MeshStandardMaterial({
      color: '#1e3a8a',
      roughness: 0.28,
      metalness: 0.85,
    });

    // Build Outdoor Environment
    this.scene.add(this.envGroup);
    this.padCollider = this.buildEnvironment(maxAniso);

    // Structure hierarchy
    this.scene.add(this.structurePivot);
    this.structurePivot.add(this.blocksGroup);
    this.structurePivot.add(this.blueprintGroup);

    // Hover Ghost Block
    this.ghostMat = new THREE.MeshBasicMaterial({
      color: '#22c55e',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.ghostMesh = new THREE.Mesh(this.boxGeo, this.ghostMat);
    this.ghostMesh.visible = false;
    this.ghostEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(this.hitGeo),
      new THREE.LineBasicMaterial({ color: '#ffffff' })
    );
    this.ghostMesh.add(this.ghostEdge);
    this.scene.add(this.ghostMesh);

    // Weather Particle Systems
    const { rainPts, rainPos, snowPts, snowPos, windGrp, windList } =
      this.createWeatherSystems();
    this.rainPoints = rainPts;
    this.rainPositions = rainPos;
    this.snowPoints = snowPts;
    this.snowPositions = snowPos;
    this.windStreaks = windGrp;
    this.windItems = windList;
    this.scene.add(this.rainPoints);
    this.scene.add(this.snowPoints);
    this.scene.add(this.windStreaks);

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind Events
    this.bindEvents();
    this.startLoop();
  }

  private buildEnvironment(maxAniso: number): THREE.Mesh {
    // 1. Wide rolling terrain plane extending far to the fog horizon
    const farGroundGeo = new THREE.CylinderGeometry(85, 90, 2, 48);
    const farGroundMat = new THREE.MeshStandardMaterial({
      color: '#76b947',
      roughness: 0.92,
      metalness: 0.0,
    });
    const farGround = new THREE.Mesh(farGroundGeo, farGroundMat);
    farGround.position.set(0, -1.6, 0);
    farGround.receiveShadow = true;
    this.envGroup.add(farGround);

    // 2. Meadow island stepped terrace around the 10x10 build pad
    const islandGeo = new THREE.BoxGeometry(16, 1.2, 16);
    const islandMat = new THREE.MeshStandardMaterial({
      color: '#5da637',
      roughness: 0.88,
      metalness: 0.0,
    });
    const island = new THREE.Mesh(islandGeo, islandMat);
    island.position.set(0, -0.8, 0);
    island.receiveShadow = true;
    this.envGroup.add(island);

    // Contact shadow beneath foundation pad
    const shadowTex = createContactShadowTexture();
    this.texturesToDispose.push(shadowTex);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.18;
    this.envGroup.add(contactShadow);

    // 3. Foundation Engineering Pad (10x10, top surface at y = 0)
    const padTex = createGridPadTexture(maxAniso);
    this.texturesToDispose.push(padTex);
    const padSideMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.78,
      metalness: 0.08,
    });
    const padTopMat = new THREE.MeshStandardMaterial({
      map: padTex,
      roughness: 0.68,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const padGeo = new THREE.BoxGeometry(GRID_SIZE, 0.36, GRID_SIZE);
    const padMesh = new THREE.Mesh(padGeo, [
      padSideMat,
      padSideMat,
      padTopMat,
      padSideMat,
      padSideMat,
      padSideMat,
    ]);
    padMesh.position.set(0, -0.18, 0);
    padMesh.receiveShadow = true;
    padMesh.userData.isPad = true;
    this.envGroup.add(padMesh);

    // 4. Distant voxel hills ring (Natural outdoor perimeter, no walls!)
    const hillGeo = new THREE.BoxGeometry(1, 1, 1);
    const hillMat = new THREE.MeshStandardMaterial({
      color: '#67a93e',
      roughness: 0.9,
      metalness: 0,
    });
    const hillCount = 42;
    const hills = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
    hills.receiveShadow = true;
    const hillColor = new THREE.Color();
    for (let i = 0; i < hillCount; i++) {
      const angle = (i / hillCount) * Math.PI * 2;
      const radius = 26 + (i % 3) * 6;
      const hx = Math.cos(angle) * radius;
      const hz = Math.sin(angle) * radius;
      const sx = 6 + (i % 4) * 2.5;
      const sy = 2.5 + ((i * 7) % 5) * 1.4;
      const sz = 6 + ((i + 2) % 4) * 2.5;
      _vec3.set(hx, sy * 0.5 - 0.8, hz);
      _quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle * 0.5);
      _vec3B.set(sx, sy, sz);
      _mat4.compose(_vec3, _quat, _vec3B);
      hills.setMatrixAt(i, _mat4);
      hillColor.setHSL(0.27 + (i % 3) * 0.015, 0.45, 0.42 + (i % 4) * 0.03);
      hills.setColorAt(i, hillColor);
    }
    hills.computeBoundingSphere();
    this.envGroup.add(hills);

    // 5. Composite 4-Part Stylized Trees around the meadow
    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#78350f',
      roughness: 0.9,
    });
    const leafMat1 = new THREE.MeshStandardMaterial({
      color: '#22c55e',
      roughness: 0.8,
    });
    const leafMat2 = new THREE.MeshStandardMaterial({
      color: '#16a34a',
      roughness: 0.78,
    });
    const treePositions = [
      [-9.5, -8.5],
      [-11.5, 2.5],
      [-8.5, 10.5],
      [9.5, -9.0],
      [11.0, 1.5],
      [8.8, 9.8],
      [1.5, -10.5],
      [-2.5, 11.2],
      [13.5, -5.5],
      [-13.5, -3.5],
    ];

    treePositions.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const s = 0.85 + (idx % 3) * 0.22;
      tree.position.set(tx, -0.2, tz);
      tree.scale.setScalar(s);

      // Part 1: Trunk (bottom-center pivot)
      const trunk = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 1.6, 0.55),
        trunkMat
      );
      trunk.position.y = 0.8;
      trunk.castShadow = true;
      tree.add(trunk);

      // Part 2: Lower canopy tier
      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.1, 1.9),
        leafMat2
      );
      c1.position.y = 2.0;
      c1.castShadow = true;
      tree.add(c1);

      // Part 3: Middle canopy tier
      const c2 = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 1.4),
        leafMat1
      );
      c2.position.y = 2.8;
      c2.castShadow = true;
      tree.add(c2);

      // Part 4: Top crown
      const c3 = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.7, 0.85),
        leafMat1
      );
      c3.position.y = 3.45;
      tree.add(c3);

      this.envGroup.add(tree);
      this.trees.push({ group: tree, basePhase: idx * 1.1 });
    });

    // 6. Composite Multi-Part Drifting Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      metalness: 0,
    });
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      const mainPuff = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.9, 2.0),
        cloudMat
      );
      const leftPuff = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.7, 1.5),
        cloudMat
      );
      leftPuff.position.set(-1.6, -0.15, 0.2);
      const topPuff = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.8, 1.4),
        cloudMat
      );
      topPuff.position.set(0.3, 0.65, 0);
      cloud.add(mainPuff, leftPuff, topPuff);

      const cx = -18 + i * 7.5;
      const cy = 11.5 + (i % 3) * 2.2;
      const cz = -14 + ((i * 5) % 16);
      cloud.position.set(cx, cy, cz);
      this.envGroup.add(cloud);
      this.clouds.push({
        group: cloud,
        speed: 0.35 + (i % 3) * 0.18,
        baseX: cx,
      });
    }

    return padMesh;
  }

  private createWeatherSystems() {
    // Rain
    const rainCount = 650;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 22;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: '#bae6fd',
      size: 0.14,
      transparent: true,
      opacity: 0.75,
    });
    const rainPts = new THREE.Points(rainGeo, rainMat);
    rainPts.visible = false;

    // Snow
    const snowCount = 550;
    const snowPos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPos[i * 3] = (Math.random() - 0.5) * 22;
      snowPos[i * 3 + 1] = Math.random() * 14;
      snowPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 0.22,
      transparent: true,
      opacity: 0.9,
    });
    const snowPts = new THREE.Points(snowGeo, snowMat);
    snowPts.visible = false;

    // Wind Streaks
    const windGrp = new THREE.Group();
    const windList: { mesh: THREE.Mesh; speed: number }[] = [];
    const streakGeo = new THREE.BoxGeometry(2.2, 0.05, 0.05);
    const streakMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.48,
    });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(streakGeo, streakMat);
      m.position.set(
        (Math.random() - 0.5) * 20,
        0.8 + Math.random() * 8,
        (Math.random() - 0.5) * 14
      );
      windGrp.add(m);
      windList.push({ mesh: m, speed: 12 + Math.random() * 10 });
    }
    windGrp.visible = false;

    return { rainPts, rainPos, snowPts, snowPos, windGrp, windList };
  }

  private createBlockVisual(block: VoxelBlock): BlockVisualEntry {
    const group = new THREE.Group();
    const tintMeshes: THREE.Mesh[] = [];
    const baseColors: THREE.Color[] = [];

    const mainMat = this.materialCache.get(block.material)!.clone();

    if (block.material === 'brace') {
      // Composite 7-part Seismic Cross-Brace Frame
      const postGeo = new THREE.BoxGeometry(0.16, 0.96, 0.16);
      const collarGeo = new THREE.BoxGeometry(0.96, 0.14, 0.96);
      const diagGeo = new THREE.BoxGeometry(0.14, 1.18, 0.14);
      const damperGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12);

      const darkMat = this.steelDarkMat.clone();
      const amberMat = this.braceAccentMat.clone();

      const offsets = [
        [-0.38, -0.38],
        [0.38, -0.38],
        [-0.38, 0.38],
        [0.38, 0.38],
      ];
      for (const [ox, oz] of offsets) {
        const post = new THREE.Mesh(postGeo, darkMat);
        post.position.set(ox, 0, oz);
        post.castShadow = true;
        post.receiveShadow = true;
        group.add(post);
        tintMeshes.push(post);
        baseColors.push(darkMat.color.clone());
      }

      const topCollar = new THREE.Mesh(collarGeo, darkMat);
      topCollar.position.y = 0.41;
      const botCollar = new THREE.Mesh(collarGeo, darkMat);
      botCollar.position.y = -0.41;
      group.add(topCollar, botCollar);
      tintMeshes.push(topCollar, botCollar);
      baseColors.push(darkMat.color.clone(), darkMat.color.clone());

      // Two crossed diagonals on front & back
      for (const zOff of [-0.36, 0.36]) {
        const d1 = new THREE.Mesh(diagGeo, amberMat);
        d1.position.set(0, 0, zOff);
        d1.rotation.z = Math.PI / 4;
        d1.castShadow = true;
        const d2 = new THREE.Mesh(diagGeo, amberMat);
        d2.position.set(0, 0, zOff);
        d2.rotation.z = -Math.PI / 4;
        d2.castShadow = true;
        group.add(d1, d2);
        tintMeshes.push(d1, d2);
        baseColors.push(amberMat.color.clone(), amberMat.color.clone());
      }

      // Central seismic damper cylinder
      const damper = new THREE.Mesh(damperGeo, amberMat);
      damper.rotation.x = Math.PI / 2;
      group.add(damper);
      tintMeshes.push(damper);
      baseColors.push(amberMat.color.clone());
    } else if (block.material === 'steel') {
      // Composite 3-part Structural Steel Column/Beam Module
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.88, 0.84),
        mainMat
      );
      core.castShadow = true;
      core.receiveShadow = true;
      group.add(core);
      tintMeshes.push(core);
      baseColors.push(mainMat.color.clone());

      const flangeMat = this.steelDarkMat.clone();
      const flangeGeo = new THREE.BoxGeometry(0.96, 0.1, 0.96);
      const topF = new THREE.Mesh(flangeGeo, flangeMat);
      topF.position.y = 0.43;
      const botF = new THREE.Mesh(flangeGeo, flangeMat);
      botF.position.y = -0.43;
      group.add(topF, botF);
      tintMeshes.push(topF, botF);
      baseColors.push(flangeMat.color.clone(), flangeMat.color.clone());
    } else {
      const body = new THREE.Mesh(this.boxGeo, mainMat);
      body.castShadow = block.material !== 'glass';
      body.receiveShadow = true;
      group.add(body);
      tintMeshes.push(body);
      baseColors.push(mainMat.color.clone());
    }

    // Snow cap overlay (visible when snowLoad > 20 and top is exposed)
    const snowCap = new THREE.Mesh(this.snowCapGeo, this.snowCapMat);
    snowCap.position.y = 0.54;
    snowCap.visible = false;
    group.add(snowCap);

    // Invisible outer 1x1x1 collider mesh for accurate face raycasting
    const hitMesh = new THREE.Mesh(this.hitGeo, this.hitMat);
    hitMesh.userData.voxelCoord = { x: block.x, y: block.y, z: block.z };
    group.add(hitMesh);

    group.position.set(block.x - 4.5, block.y + 0.5, block.z - 4.5);
    group.scale.setScalar(0.1);
    this.blocksGroup.add(group);

    return {
      group,
      hitMesh,
      tintMeshes,
      baseColors,
      snowCap,
      block,
      spawnAnim: 0,
    };
  }

  public syncBlocks(blocks: VoxelBlock[]) {
    const incomingKeys = new Set<string>();
    for (const b of blocks) {
      const k = `${b.x},${b.y},${b.z}`;
      incomingKeys.add(k);
      const existing = this.blockVisuals.get(k);
      if (existing) {
        if (existing.block.material !== b.material) {
          this.disposeBlockEntry(existing);
          this.blockVisuals.delete(k);
          const fresh = this.createBlockVisual(b);
          this.blockVisuals.set(k, fresh);
          this.spawnParticles(fresh.group.position, MATERIALS[b.material].colorHex, 7);
        }
      } else {
        const fresh = this.createBlockVisual(b);
        this.blockVisuals.set(k, fresh);
        this.spawnParticles(fresh.group.position, MATERIALS[b.material].colorHex, 7);
      }
    }

    // Remove deleted blocks
    for (const [k, entry] of this.blockVisuals.entries()) {
      if (!incomingKeys.has(k)) {
        this.spawnParticles(
          entry.group.position,
          MATERIALS[entry.block.material].colorHex,
          5
        );
        this.disposeBlockEntry(entry);
        this.blockVisuals.delete(k);
      }
    }

    this.refreshSnowCaps();
    this.applyStressTint();
  }

  private disposeBlockEntry(entry: BlockVisualEntry) {
    this.blocksGroup.remove(entry.group);
    for (const m of entry.tintMeshes) {
      if (Array.isArray(m.material)) {
        m.material.forEach((mat) => mat.dispose());
      } else {
        m.material.dispose();
      }
    }
  }

  public setBlueprint(blueprint: BlueprintVoxel[]) {
    // Clear existing blueprint meshes
    while (this.blueprintGroup.children.length > 0) {
      const c = this.blueprintGroup.children[0] as THREE.Mesh;
      if (c.material instanceof THREE.Material) c.material.dispose();
      this.blueprintGroup.remove(c);
    }

    for (const bv of blueprint) {
      const spec = MATERIALS[bv.material];
      const mat = new THREE.MeshBasicMaterial({
        color: spec.colorHex,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.boxGeo, mat);
      mesh.position.set(bv.x - 4.5, bv.y + 0.5, bv.z - 4.5);
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(this.boxGeo),
        new THREE.LineBasicMaterial({
          color: spec.accentHex,
          transparent: true,
          opacity: 0.45,
        })
      );
      mesh.add(edge);
      this.blueprintGroup.add(mesh);
    }
  }

  public setShowBlueprint(show: boolean) {
    this.showBlueprint = show;
    this.blueprintGroup.visible = show && !this.isTitleMode;
  }

  public setTool(tool: ActiveTool) {
    this.activeTool = tool;
  }

  public setMaterial(mat: MaterialId) {
    this.activeMaterial = mat;
  }

  public setTitleMode(title: boolean) {
    this.isTitleMode = title;
    this.ghostMesh.visible = false;
    this.blueprintGroup.visible = this.showBlueprint && !title;
    this.controls.enabled = !title;
    if (!title) {
      this.setCameraPreset('isometric');
    }
  }

  public setShowStressView(show: boolean) {
    this.showStressView = show;
    this.applyStressTint();
  }

  public setSafetyReport(report: SafetyReport) {
    this.latestReport = report;
    this.applyStressTint();
  }

  public setWeather(w: WeatherState) {
    this.weather = { ...w };
    this.rainPoints.visible = w.rainIntensity > 5;
    (this.rainPoints.material as THREE.PointsMaterial).opacity =
      0.35 + (w.rainIntensity / 100) * 0.55;
    this.snowPoints.visible = w.snowLoad > 5;
    this.windStreaks.visible = w.windSpeed > 35;
    this.refreshSnowCaps();
  }

  public setSimulating(sim: boolean) {
    this.isSimulating = sim;
    if (!sim) {
      this.structurePivot.position.set(0, 0, 0);
      this.structurePivot.rotation.set(0, 0, 0);
    }
  }

  public triggerCollapseDebris(failedKeys: string[]) {
    for (const k of failedKeys) {
      const entry = this.blockVisuals.get(k);
      if (!entry) continue;
      const matColor = MATERIALS[entry.block.material].colorHex;
      for (let i = 0; i < 4; i++) {
        const piece = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.42, 0.42),
          new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.7 })
        );
        piece.position.copy(entry.group.position);
        piece.position.x += (Math.random() - 0.5) * 0.4;
        piece.position.z += (Math.random() - 0.5) * 0.4;
        piece.castShadow = true;
        this.scene.add(piece);
        this.debris.push({
          mesh: piece,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 4.5,
            1.5 + Math.random() * 3.0,
            (Math.random() - 0.5) * 4.5
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 8
          ),
          life: 2.6,
        });
      }
    }
    this.cameraShakeIntensity = 0.35;
  }

  public setCameraPreset(preset: 'isometric' | 'front' | 'side' | 'top') {
    this.camTransition.active = true;
    this.camTransition.targetLook.set(0, 2.0, 0);
    if (preset === 'isometric') {
      this.camTransition.targetPos.set(11.5, 8.8, 12.2);
    } else if (preset === 'front') {
      this.camTransition.targetPos.set(0, 4.5, 14.5);
    } else if (preset === 'side') {
      this.camTransition.targetPos.set(14.5, 4.5, 0);
    } else {
      this.camTransition.targetPos.set(0, 16.5, 2.5);
    }
  }

  private refreshSnowCaps() {
    const showSnow = this.weather.snowLoad > 18;
    for (const [k, entry] of this.blockVisuals.entries()) {
      const aboveKey = `${entry.block.x},${entry.block.y + 1},${entry.block.z}`;
      const isExposedTop = !this.blockVisuals.has(aboveKey);
      entry.snowCap.visible = showSnow && isExposedTop && !this.showStressView;
      void k;
    }
  }

  private applyStressTint() {
    for (const [k, entry] of this.blockVisuals.entries()) {
      const res = this.latestReport?.blockResults[k];
      entry.tintMeshes.forEach((mesh, idx) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const orig = entry.baseColors[idx];
        if (!this.showStressView || !res) {
          mat.color.copy(orig);
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          return;
        }
        // Color ramp: Safe Emerald -> Caution Amber -> Critical Coral Red
        const s = res.stressRatio;
        if (s < 0.45) {
          _color.set('#10b981');
        } else if (s < 0.76) {
          _color.set('#f59e0b');
        } else {
          _color.set('#ef4444');
        }
        mat.color.copy(_color);
        mat.emissive.copy(_color);
        mat.emissiveIntensity = s >= 0.76 ? 0.38 : 0.14;
      });
    }
  }

  private spawnParticles(pos: THREE.Vector3, hex: string, count: number) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: hex });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 3.5,
          1.2 + Math.random() * 2.5,
          (Math.random() - 0.5) * 3.5
        ),
        life: 0.45,
        maxLife: 0.45,
      });
    }
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const updateNDC = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      this.isHoveringCanvas = true;
      updateNDC(e);
      if (this.isTitleMode) return;
      const now = performance.now();
      if (now - this.lastRaycastTime < 35) return;
      this.lastRaycastTime = now;
      this.updateHoverGhost();
    };

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY, button: e.button };
      updateNDC(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (this.isTitleMode) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Was orbiting/dragging

      updateNDC(e);
      const hit = this.raycastBuildTarget();
      if (!hit) return;

      const isErase = e.button === 2 || this.activeTool === 'erase';
      if (isErase) {
        if (hit.hitBlockCoord) {
          this.callbacks.onRemoveBlock(
            hit.hitBlockCoord.x,
            hit.hitBlockCoord.y,
            hit.hitBlockCoord.z
          );
          this.updateHoverGhost();
        }
      } else if (hit.placeCoord) {
        this.callbacks.onPlaceBlock(
          hit.placeCoord.x,
          hit.placeCoord.y,
          hit.placeCoord.z
        );
        this.updateHoverGhost();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onPointerLeave = () => {
      this.isHoveringCanvas = false;
      this.ghostMesh.visible = false;
      this.callbacks.onHoverChange?.(null);
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('contextmenu', onContextMenu);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('resize', onResize);

    // Store cleanup on instance
    this.cleanupListeners = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('contextmenu', onContextMenu);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupListeners: () => void = () => {};

  private raycastBuildTarget(): {
    placeCoord: { x: number; y: number; z: number } | null;
    hitBlockCoord: { x: number; y: number; z: number } | null;
  } | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const targets: THREE.Object3D[] = [this.padCollider];
    for (const entry of this.blockVisuals.values()) {
      targets.push(entry.hitMesh);
    }

    const intersects = this.raycaster.intersectObjects(targets, false);
    if (intersects.length === 0) return null;

    const first = intersects[0];
    if (first.object.userData.isPad) {
      const gx = Math.floor(first.point.x + 5);
      const gz = Math.floor(first.point.z + 5);
      if (gx >= 0 && gx < GRID_SIZE && gz >= 0 && gz < GRID_SIZE) {
        return { placeCoord: { x: gx, y: 0, z: gz }, hitBlockCoord: null };
      }
      return null;
    }

    const hitCoord = first.object.userData.voxelCoord as {
      x: number;
      y: number;
      z: number;
    };
    const normal = first.face?.normal;
    if (!normal || !hitCoord) return null;

    const nx = hitCoord.x + Math.round(normal.x);
    const ny = hitCoord.y + Math.round(normal.y);
    const nz = hitCoord.z + Math.round(normal.z);

    const validPlace =
      nx >= 0 &&
      nx < GRID_SIZE &&
      ny >= 0 &&
      ny < MAX_HEIGHT &&
      nz >= 0 &&
      nz < GRID_SIZE;

    return {
      placeCoord: validPlace ? { x: nx, y: ny, z: nz } : null,
      hitBlockCoord: hitCoord,
    };
  }

  private updateHoverGhost() {
    if (!this.isHoveringCanvas || this.isTitleMode) {
      this.ghostMesh.visible = false;
      return;
    }
    const hit = this.raycastBuildTarget();
    if (!hit) {
      this.ghostMesh.visible = false;
      this.callbacks.onHoverChange?.(null);
      return;
    }

    if (this.activeTool === 'erase' && hit.hitBlockCoord) {
      const c = hit.hitBlockCoord;
      this.ghostMesh.visible = true;
      this.ghostMesh.position.set(c.x - 4.5, c.y + 0.5, c.z - 4.5);
      this.ghostMat.color.set('#ef4444');
      this.callbacks.onHoverChange?.(c);
    } else if (this.activeTool === 'build' && hit.placeCoord) {
      const c = hit.placeCoord;
      this.ghostMesh.visible = true;
      this.ghostMesh.position.set(c.x - 4.5, c.y + 0.5, c.z - 4.5);
      this.ghostMat.color.set(MATERIALS[this.activeMaterial].colorHex);
      this.callbacks.onHoverChange?.(c);
    } else {
      this.ghostMesh.visible = false;
      this.callbacks.onHoverChange?.(null);
    }
  }

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateSimulation(dt, elapsed);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateSimulation(dt: number, elapsed: number) {
    // 1. Title screen showcase orbit
    if (this.isTitleMode) {
      const radius = 14.2;
      const angle = elapsed * 0.22;
      this.camera.position.x = Math.cos(angle) * radius;
      this.camera.position.z = Math.sin(angle) * radius;
      this.camera.position.y = 7.4 + Math.sin(elapsed * 0.35) * 0.8;
      this.camera.lookAt(0, 2.0, 0);
    } else {
      if (this.camTransition.active) {
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.camTransition.targetPos.x,
          6,
          dt
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.camTransition.targetPos.y,
          6,
          dt
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.camTransition.targetPos.z,
          6,
          dt
        );
        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.camTransition.targetLook.x,
          6,
          dt
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.camTransition.targetLook.y,
          6,
          dt
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.camTransition.targetLook.z,
          6,
          dt
        );
        if (
          this.camera.position.distanceTo(this.camTransition.targetPos) < 0.08
        ) {
          this.camTransition.active = false;
        }
      }
      this.controls.update();
    }

    // 2. Smooth sky & lighting adaptation to Weather
    const stormFactor = Math.min(
      1,
      (this.weather.rainIntensity / 100) * 0.7 +
        (this.weather.windSpeed / 140) * 0.35
    );
    const snowFactor = this.weather.snowLoad / 100;
    this.currentSkyColor.copy(this.skyDayColor);
    if (snowFactor > 0.1) {
      this.currentSkyColor.lerp(this.skySnowColor, snowFactor * 0.75);
    }
    if (stormFactor > 0.05) {
      this.currentSkyColor.lerp(this.skyStormColor, stormFactor * 0.85);
    }
    this.scene.background = this.currentSkyColor;
    this.fog.color.copy(this.currentSkyColor);
    this.keyLight.intensity = THREE.MathUtils.damp(
      this.keyLight.intensity,
      1.65 - stormFactor * 0.85,
      4,
      dt
    );

    // 3. Animate clouds & swaying trees
    const windRatio = this.weather.windSpeed / 140;
    for (const c of this.clouds) {
      c.group.position.x += (c.speed + windRatio * 3.5) * dt;
      if (c.group.position.x > 24) c.group.position.x = -24;
    }
    for (const t of this.trees) {
      t.group.rotation.z =
        Math.sin(elapsed * (1.8 + windRatio * 6) + t.basePhase) *
        (0.015 + windRatio * 0.14);
    }

    // 4. Weather particles
    if (this.rainPoints.visible) {
      const windPush = (this.weather.windSpeed / 100) * 5.5;
      const arr = this.rainPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += windPush * dt;
        arr[i + 1] -= 19 * dt;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 13.5;
          arr[i] = (Math.random() - 0.5) * 22;
        }
      }
      this.rainPoints.geometry.attributes.position.needsUpdate = true;
    }

    if (this.snowPoints.visible) {
      const windPush = (this.weather.windSpeed / 100) * 3.2;
      const arr = this.snowPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += (windPush + Math.sin(elapsed * 2 + i) * 0.6) * dt;
        arr[i + 1] -= 3.2 * dt;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 13.5;
          arr[i] = (Math.random() - 0.5) * 22;
        }
      }
      this.snowPoints.geometry.attributes.position.needsUpdate = true;
    }

    if (this.windStreaks.visible) {
      for (const w of this.windItems) {
        w.mesh.position.x += (w.speed * (0.4 + windRatio)) * dt;
        if (w.mesh.position.x > 11) w.mesh.position.x = -11;
      }
    }

    // 5. Block spawn spring animations
    for (const entry of this.blockVisuals.values()) {
      if (entry.spawnAnim < 1) {
        entry.spawnAnim = Math.min(1, entry.spawnAnim + dt * 5.5);
        const s =
          1 + Math.sin(entry.spawnAnim * Math.PI) * 0.14 * (1 - entry.spawnAnim);
        const val = THREE.MathUtils.lerp(0.25, 1.0, entry.spawnAnim) * s;
        entry.group.scale.setScalar(val);
      }
    }

    // 6. Active Earthquake & Wind Structural Sway during Simulation
    if (this.isSimulating) {
      const quakeAmp = (this.weather.earthquake / 8.0) * 0.14;
      const windAmp = Math.pow(this.weather.windSpeed / 140, 1.5) * 0.045;
      if (quakeAmp > 0.005) {
        this.structurePivot.position.x =
          Math.sin(elapsed * 32) * quakeAmp +
          Math.cos(elapsed * 21) * quakeAmp * 0.5;
        this.structurePivot.position.z =
          Math.cos(elapsed * 28) * quakeAmp * 0.8;
        this.cameraShakeIntensity = Math.max(
          this.cameraShakeIntensity,
          quakeAmp * 0.45
        );
      } else {
        this.structurePivot.position.set(0, 0, 0);
      }
      this.structurePivot.rotation.z =
        -windAmp - Math.sin(elapsed * 4.5) * windAmp * 0.5;
      this.structurePivot.rotation.x = Math.sin(elapsed * 18) * quakeAmp * 0.18;
    }

    if (this.cameraShakeIntensity > 0.002 && !this.isTitleMode) {
      this.camera.position.x +=
        (Math.random() - 0.5) * this.cameraShakeIntensity;
      this.camera.position.y +=
        (Math.random() - 0.5) * this.cameraShakeIntensity;
      this.cameraShakeIntensity = THREE.MathUtils.damp(
        this.cameraShakeIntensity,
        0,
        8,
        dt
      );
    }

    // 7. Update falling debris & particles
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.vel.y -= 16 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += d.rotVel.x * dt;
      d.mesh.rotation.y += d.rotVel.y * dt;
      if (d.mesh.position.y < 0.2) {
        d.mesh.position.y = 0.2;
        d.vel.y *= -0.35;
        d.vel.x *= 0.7;
        d.vel.z *= 0.7;
      }
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        d.mesh.geometry.dispose();
        (d.mesh.material as THREE.Material).dispose();
        this.debris.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vel.y -= 9 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.life -= dt;
      const scale = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(scale);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.controls.dispose();

    for (const entry of this.blockVisuals.values()) {
      this.disposeBlockEntry(entry);
    }
    this.blockVisuals.clear();

    for (const mat of this.materialCache.values()) {
      mat.dispose();
    }
    for (const tex of this.texturesToDispose) {
      tex.dispose();
    }

    this.boxGeo.dispose();
    this.hitGeo.dispose();
    this.snowCapGeo.dispose();
    this.particleGeo.dispose();
    this.snowCapMat.dispose();
    this.braceAccentMat.dispose();
    this.steelDarkMat.dispose();
    this.hitMat.dispose();
    this.ghostMat.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
