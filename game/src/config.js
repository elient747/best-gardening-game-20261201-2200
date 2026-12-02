// Sproutkeeper tuning: one screen, four beds, four crops, four seasons.
// The canvas is a fixed 1280x720 stage; the page scales it to the window.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const SEASON_SECONDS = 40;
export const DAYS_PER_SEASON = 10;
export const BED_COUNT = 4;

export const SEASONS = [
  { name: 'Spring', short: 'SPR', crop: 'carrot', sky: ['#bfe8c9', '#e8f6d8'], ground: '#7fb069', accent: '#e76f9b' },
  { name: 'Summer', short: 'SUM', crop: 'tomato', sky: ['#ffe9a8', '#fff6d6'], ground: '#e9b949', accent: '#e4572e' },
  { name: 'Autumn', short: 'AUT', crop: 'pumpkin', sky: ['#ffd9a0', '#ffeecf'], ground: '#c97b2d', accent: '#8c4a1f' },
  { name: 'Winter', short: 'WIN', crop: 'cabbage', sky: ['#cfe4f7', '#eef6fd'], ground: '#8fa8bf', accent: '#3d6e9e' },
];

// Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 ready, 5 wilted.
export const STAGE = { EMPTY: 0, SEED: 1, SPROUT: 2, GROWING: 3, READY: 4, WILTED: 5 };
export const STAGE_NAMES = ['empty', 'seed', 'sprout', 'growing', 'ready', 'wilted'];

export const CROPS = {
  carrot:  { key: '1', name: 'Carrot',  value: 12, growSeconds: 10, season: 0, leaf: '#4d9b47', fruit: '#e8722a', label: 'Carrot' },
  tomato:  { key: '2', name: 'Tomato',  value: 18, growSeconds: 14, season: 1, leaf: '#3e8e41', fruit: '#d9382b', label: 'Tomato' },
  pumpkin: { key: '3', name: 'Pumpkin', value: 25, growSeconds: 18, season: 2, leaf: '#5a8f3c', fruit: '#e8862e', label: 'Pumpkin' },
  cabbage: { key: '4', name: 'Cabbage', value: 15, growSeconds: 12, season: 3, leaf: '#7fb069', fruit: '#a8d5a2', label: 'Cabbage' },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'cabbage'];

// Layout of the garden floor (canvas coordinates).
export const LAYOUT = {
  topBar: 64,
  panel: { x: 0, y: 64, w: 208, h: 656 },
  beds: { y: 300, w: 236, h: 168, gap: 18, x0: 232 },
  gardenerY: 560,
  soilY: 300,
};
export function bedRect(index) {
  return {
    x: LAYOUT.beds.x0 + index * (LAYOUT.beds.w + LAYOUT.beds.gap),
    y: LAYOUT.beds.y,
    w: LAYOUT.beds.w,
    h: LAYOUT.beds.h,
  };
}
export function bedCenterX(index) {
  const r = bedRect(index);
  return r.x + r.w / 2;
}

export const MOISTURE_DRAIN_SECONDS = 30; // full to dry
export const WATER_AMOUNT = 0.55;         // moisture added per watering
export const WATERING_SECONDS = 0.8;      // droplet animation length
export const WILT_SECONDS = 12;           // ready crop left alone wilts
export const SNAIL_MIN_SECONDS = 16;      // earliest first snail
export const SNAIL_MAX_SECONDS = 28;      // latest next snail
export const SNAIL_STAY_SECONDS = 8;      // time to shoo it before it eats
export const SEASON_SEED_BONUS = 4;       // seeds of the new season's crop
export const OTHER_SEED_BONUS = 1;        // seeds of every other crop
export const START_SEEDS = 5;
