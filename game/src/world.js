// Sproutkeeper world: four beds, four crops, four seasons, one gardener.
// The world is pure state plus step(): given a fixed timestep and the
// player's input it advances growth, moisture, snails and seasons, and
// returns the events the sound layer should play. No DOM, no audio here,
// so the same code runs in the browser and in the screenshot stager.
import {
  BED_COUNT, CROPS, CROP_ORDER, MOISTURE_DRAIN_SECONDS, OTHER_SEED_BONUS,
  SEASON_SECONDS, SEASON_SEED_BONUS, SEASONS, SNAIL_MAX_SECONDS,
  SNAIL_MIN_SECONDS, SNAIL_STAY_SECONDS, STAGE, START_SEEDS,
  WATERING_SECONDS, WATER_AMOUNT, WILT_SECONDS, bedCenterX,
} from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_PLANT = 'plant';
export const EVENT_WATER = 'water';
export const EVENT_HARVEST = 'harvest';
export const EVENT_WILT = 'wilt';
export const EVENT_SNAIL = 'snail';
export const EVENT_SHOO = 'shoo';
export const EVENT_SEASON = 'season';
export const EVENT_OVER = 'over';
export const EVENT_ERROR = 'error';

function freshBed() {
  return { crop: null, stage: STAGE.EMPTY, progress: 0, moisture: 0.4, readyTime: 0, snail: null };
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = mulberry32(this.seed);
    this.seasonIndex = 0;
    this.seasonTime = 0;
    this.coins = 0;
    this.seeds = {};
    this.harvested = {};
    for (const name of CROP_ORDER) {
      this.seeds[name] = START_SEEDS;
      this.harvested[name] = 0;
    }
    this.beds = Array.from({ length: BED_COUNT }, () => freshBed());
    this.gardener = { bed: 0, x: bedCenterX(0), watering: 0, facing: 1 };
    this.nextSnailIn = range(this.rng, SNAIL_MIN_SECONDS, SNAIL_MAX_SECONDS);
    this.over = false;
    this.elapsed = 0;
    this.stats = { planted: 0, watered: 0, harvested: 0, wilted: 0, snailsShooed: 0, snailsAte: 0 };
  }

  get season() {
    return SEASONS[this.seasonIndex];
  }

  get day() {
    return Math.min(10, Math.floor(this.seasonTime / (SEASON_SECONDS / 10)) + 1);
  }

  get yearDone() {
    return this.seasonIndex >= SEASONS.length;
  }

  get totalHarvested() {
    return CROP_ORDER.reduce((sum, name) => sum + this.harvested[name], 0);
  }

  seasonOf(cropName) {
    return CROPS[cropName].season;
  }

  inSeason(cropName) {
    return this.seasonOf(cropName) === this.seasonIndex;
  }

  // --- player actions (each returns true when it did something) ---

  plantSeed(bedIndex, cropName) {
    const bed = this.beds[bedIndex];
    if (this.over || !bed || bed.stage !== STAGE.EMPTY) return false;
    if (!CROPS[cropName] || this.seeds[cropName] <= 0) return false;
    this.seeds[cropName] -= 1;
    bed.crop = cropName;
    bed.stage = STAGE.SEED;
    bed.progress = 0;
    bed.moisture = Math.max(bed.moisture, 0.35);
    bed.readyTime = 0;
    this.stats.planted += 1;
    return true;
  }

  waterBed(bedIndex) {
    const bed = this.beds[bedIndex];
    if (this.over || !bed || bed.stage === STAGE.EMPTY || this.gardener.watering > 0) return false;
    bed.moisture = Math.min(1, bed.moisture + WATER_AMOUNT);
    this.gardener.watering = WATERING_SECONDS;
    this.stats.watered += 1;
    return true;
  }

  harvestBed(bedIndex) {
    const bed = this.beds[bedIndex];
    if (this.over || !bed || bed.stage !== STAGE.READY) return false;
    const crop = CROPS[bed.crop];
    const pay = crop.value * (this.inSeason(bed.crop) ? 2 : 1);
    this.coins += pay;
    this.harvested[bed.crop] += 1;
    this.stats.harvested += 1;
    this.beds[bedIndex] = freshBed();
    this.beds[bedIndex].moisture = 0.4;
    return true;
  }

  clearBed(bedIndex) {
    const bed = this.beds[bedIndex];
    if (this.over || !bed || bed.stage !== STAGE.WILTED) return false;
    this.beds[bedIndex] = freshBed();
    return true;
  }

  shooSnail(bedIndex) {
    const bed = this.beds[bedIndex];
    if (this.over || !bed || !bed.snail) return false;
    bed.snail = null;
    this.stats.snailsShooed += 1;
    return true;
  }

  // --- the clock ---

  step(dt, input = {}) {
    const events = [];
    if (this.over) return events;
    this.elapsed += dt;

    // Gardener walks toward the selected bed.
    if (typeof input.selectBed === 'number') {
      this.gardener.bed = Math.max(0, Math.min(BED_COUNT - 1, input.selectBed));
    }
    if (input.move === -1 && this.gardener.bed > 0) this.gardener.bed -= 1;
    if (input.move === 1 && this.gardener.bed < BED_COUNT - 1) this.gardener.bed += 1;
    if (this.gardener.watering > 0) this.gardener.watering = Math.max(0, this.gardener.watering - dt);

    // One-shot actions, in the order a player would mean them.
    if (input.plant && this.plantSeed(this.gardener.bed, input.plant)) events.push(EVENT_PLANT);
    else if (input.plant) events.push(EVENT_ERROR);
    if (input.water && this.waterBed(this.gardener.bed)) events.push(EVENT_WATER);
    if (input.harvest && this.harvestBed(this.gardener.bed)) events.push(EVENT_HARVEST);
    if (input.clear && this.clearBed(this.gardener.bed)) events.push(EVENT_PLANT);
    if (input.shoo) {
      for (let i = 0; i < BED_COUNT; i += 1) {
        if (this.shooSnail(i)) { events.push(EVENT_SHOO); break; }
      }
    }

    // Growth: only a moist bed grows; the season's own crop grows twice
    // as fast, a crop out of its season half as fast.
    for (const bed of this.beds) {
      if (bed.stage === STAGE.EMPTY || bed.stage === STAGE.WILTED) continue;
      bed.moisture = Math.max(0, bed.moisture - dt / MOISTURE_DRAIN_SECONDS);
      if (bed.moisture <= 0) continue;
      const crop = CROPS[bed.crop];
      const rate = this.inSeason(bed.crop) ? 2 : 0.5;
      bed.progress += (dt * rate) / crop.growSeconds;
      if (bed.progress >= 1) {
        bed.progress = 1;
        bed.stage = STAGE.READY;
      } else if (bed.progress >= 0.55) bed.stage = STAGE.GROWING;
      else if (bed.progress >= 0.25) bed.stage = STAGE.SPROUT;
      else bed.stage = STAGE.SEED;
      if (bed.stage === STAGE.READY) {
        bed.readyTime += dt;
        if (bed.readyTime >= WILT_SECONDS) {
          bed.stage = STAGE.WILTED;
          this.stats.wilted += 1;
          events.push(EVENT_WILT);
        }
      }
    }

    // Snails: one arrives on a planted bed every so often, and eats the
    // crop if nobody shoos it away in time.
    this.nextSnailIn -= dt;
    if (this.nextSnailIn <= 0) {
      const planted = this.beds.map((b, i) => (b.stage !== STAGE.EMPTY && !b.snail ? i : -1)).filter((i) => i >= 0);
      if (planted.length > 0) {
        const at = planted[Math.floor(this.rng() * planted.length)];
        this.beds[at].snail = { t: SNAIL_STAY_SECONDS };
        events.push(EVENT_SNAIL);
      }
      this.nextSnailIn = range(this.rng, SNAIL_MIN_SECONDS, SNAIL_MAX_SECONDS);
    }
    for (const bed of this.beds) {
      if (!bed.snail) continue;
      bed.snail.t -= dt;
      if (bed.snail.t <= 0) {
        bed.snail = null;
        this.stats.snailsAte += 1;
        if (bed.stage === STAGE.SEED) {
          this.beds[this.beds.indexOf(bed)] = freshBed();
        } else {
          bed.stage = Math.max(STAGE.SEED, bed.stage - 1);
          bed.progress = Math.max(0, bed.progress - 0.3);
          bed.readyTime = 0;
        }
        events.push(EVENT_WILT);
      }
    }

    // Seasons: 40 seconds each; a new season brings fresh seeds, and
    // after Winter the year is over and the game ends.
    this.seasonTime += dt;
    if (this.seasonTime >= SEASON_SECONDS) {
      this.seasonTime -= SEASON_SECONDS;
      this.seasonIndex += 1;
      if (this.yearDone) {
        this.over = true;
        events.push(EVENT_OVER);
      } else {
        const next = SEASONS[this.seasonIndex];
        this.seeds[next.crop] += SEASON_SEED_BONUS;
        for (const name of CROP_ORDER) {
          if (name !== next.crop) this.seeds[name] += OTHER_SEED_BONUS;
        }
        events.push(EVENT_SEASON);
      }
    }
    return events;
  }
}
