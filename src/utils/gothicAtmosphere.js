/**
 * Session-consistent procedural atmosphere profiles for MYTHOS INDIA.
 * Governs subtle bottom smoke variation, minimal corner cobwebs, and lightning silhouettes.
 */

const SESSION_SALT = Math.floor(Math.random() * 0xffffff);

function hashString(str, salt = SESSION_SALT) {
  let h = (2166136261 ^ salt) >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seedNum) {
  let s = seedNum >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SMOKE_PRESETS = [
  {
    name: 'subtle-floor-drift',
    intensity: 0.88,
    speed: 0.9,
    direction: 1,
    floorOpacity: 0.85,
    plumeScale: 1.0,
  },
  {
    name: 'sweeping-mist-bank',
    intensity: 0.78,
    speed: 1.24,
    direction: -1,
    floorOpacity: 0.76,
    plumeScale: 0.94,
  },
  {
    name: 'quiet-ground-veil',
    intensity: 0.62,
    speed: 0.72,
    direction: 1,
    floorOpacity: 0.6,
    plumeScale: 0.88,
  },
  {
    name: 'rolling-monsoon-edge',
    intensity: 0.98,
    speed: 1.08,
    direction: -1,
    floorOpacity: 0.92,
    plumeScale: 1.05,
  },
  {
    name: 'faint-night-floor',
    intensity: 0.48,
    speed: 0.64,
    direction: 1,
    floorOpacity: 0.48,
    plumeScale: 0.84,
  },
];

export const HERO_SMOKE_CONFIG = {
  name: 'hero-minimal-billow',
  intensity: 0.96,
  speed: 0.95,
  direction: 1,
  floorOpacity: 0.9,
  plumeScale: 1.0,
};

export function getSceneSmokeConfig(sceneId, sceneIndex) {
  if (sceneIndex === 0 || sceneId === 'prologue') {
    return HERO_SMOKE_CONFIG;
  }
  const rng = createSeededRng(hashString(`smoke:${sceneId}`));
  const roll = rng();
  if (roll < 0.22) {
    return {
      ...SMOKE_PRESETS[4],
      direction: rng() > 0.5 ? 1 : -1,
    };
  }
  const preset = SMOKE_PRESETS[Math.floor(rng() * 4)];
  return {
    ...preset,
    direction: rng() > 0.5 ? 1 : -1,
    intensity: preset.intensity * (0.86 + rng() * 0.24),
    speed: preset.speed * (0.86 + rng() * 0.34),
  };
}

export function getSceneCobwebConfig(sceneId, sceneIndex) {
  const seed = hashString(`web:${sceneId}:${sceneIndex}`);
  const rng = createSeededRng(seed);
  const perimeterLayout = Math.floor(rng() * 4);
  const headlineCorner = rng() > 0.5 ? 'tr' : 'tl';
  const showHeadlineWeb = sceneIndex === 0 || rng() > 0.4;
  const showButtonWeb = sceneIndex === 0 || rng() > 0.32;
  return {
    seed,
    perimeterLayout,
    headlineCorner,
    showHeadlineWeb,
    showButtonWeb,
  };
}

/**
 * Selects an atmospheric background silhouette tailored to each myth/region
 * to appear briefly during distant monsoon lightning flashes.
 */
export function getMythSilhouetteType(scene) {
  if (!scene) return 'temple-gopuram';
  const id = (scene.id || '').toLowerCase();
  const state = (scene.state || scene.region || '').toLowerCase();
  const title = (scene.title || '').toLowerCase();

  // Eerie peering eyes in dark mist for predators, spirits, and shapeshifters
  if (
    id.includes('neeli') ||
    id.includes('odiyan') ||
    id.includes('marutha') ||
    id.includes('rakshasa') ||
    id.includes('nishi')
  ) {
    return 'eyes';
  }

  // Ruined desert/stone fort ramparts
  if (
    id.includes('bhangarh') ||
    id.includes('kuldhara') ||
    id.includes('shaniwar') ||
    id.includes('pabuji') ||
    id.includes('hampi') ||
    id.includes('rani') ||
    state.includes('rajasthan') ||
    state.includes('maharashtra')
  ) {
    return 'fort-rampart';
  }

  // Sprawling ancient banyan with aerial roots
  if (
    id.includes('yakshi') ||
    id.includes('vetala') ||
    id.includes('brahmarakshas') ||
    id.includes('chathan') ||
    id.includes('bhoota') ||
    id.includes('mayong') ||
    title.includes('grove')
  ) {
    return 'banyan';
  }

  // Swaying palmyra & coastal palms
  if (
    id.includes('gandharvan') ||
    id.includes('naga') ||
    id.includes('nalukettu') ||
    id.includes('theyyam')
  ) {
    return 'swaying-palms';
  }

  // Ancient temple gopuram / stepped shrine / Kerala tharavadu roof
  return 'temple-gopuram';
}
