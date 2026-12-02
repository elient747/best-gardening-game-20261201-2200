// The screenshot scenes behind ?shot=play|water|harvest|title.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, watering on schedule, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
// Snails are kept out of the staging (nextSnailIn set far away) so a
// staged crop is never eaten mid-scene.
import { STEP, STAGE, bedCenterX } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const WATER_EVERY_STEPS = 120; // every 2 seconds of sim time

/** Step the world forward, keeping every planted bed watered. */
function advance(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (i % WATER_EVERY_STEPS === 0) {
      for (let b = 0; b < 4; b += 1) {
        const bed = world.beds[b];
        if (bed.stage !== STAGE.EMPTY && bed.stage !== STAGE.WILTED && bed.moisture < 0.7) {
          world.gardener.bed = b;
          world.gardener.watering = 0;
          world.waterBed(b);
        }
      }
    }
    world.step(STEP, {});
  }
}

function noSnails(world) {
  world.nextSnailIn = 9999;
}

function freezeGardener(world, bed, watering = 0) {
  world.gardener.bed = bed;
  world.gardener.x = bedCenterX(bed);
  world.gardener.watering = watering;
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the score to show. Scenes: play (cover), water, harvest, title.
 */
export function stageShot(name, world) {
  world.reset();
  noSnails(world);

  if (name === 'water') {
    // Spring, day 2: a sprout being watered, droplets in the air.
    world.seasonTime = 6;
    world.plantSeed(0, 'tomato');
    world.plantSeed(1, 'pumpkin');
    world.plantSeed(2, 'carrot');
    advance(world, 1.5);
    world.gardener.bed = 2;
    world.gardener.watering = 0;
    world.waterBed(2);
    freezeGardener(world, 2, 0.45);
    return { screen: SCREEN_PLAY, best: world.coins };
  }

  if (name === 'harvest') {
    // Autumn, day 5: two pumpkins ready, a carrot sprouting, 100 coins
    // already earned and two pumpkins in the basket.
    world.seasonIndex = 2;
    world.seasonTime = 0;
    world.plantSeed(0, 'pumpkin');
    world.plantSeed(1, 'pumpkin');
    world.plantSeed(2, 'pumpkin');
    advance(world, 10);
    world.harvestBed(0);
    world.harvestBed(1);
    world.plantSeed(0, 'pumpkin');
    world.plantSeed(1, 'carrot');
    advance(world, 9);
    freezeGardener(world, 0, 0);
    return { screen: SCREEN_PLAY, best: world.coins };
  }

  if (name === 'title') {
    // Spring morning: beds already sprouting behind the title card.
    world.plantSeed(0, 'carrot');
    world.plantSeed(1, 'tomato');
    world.plantSeed(2, 'pumpkin');
    world.plantSeed(3, 'cabbage');
    advance(world, 8);
    // The gardener stands at the far bed so the title text stays clear.
    freezeGardener(world, 3, 0);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  // 'play' — the cover. Summer, day 10: a ready tomato, a growing
  // pumpkin, a carrot sprout and a fresh cabbage seed, the gardener
  // mid-watering, 72 coins from three spring carrots already harvested.
  world.plantSeed(0, 'carrot');
  advance(world, 6);
  world.harvestBed(0);
  world.plantSeed(0, 'carrot');
  advance(world, 6);
  world.harvestBed(0);
  world.plantSeed(1, 'carrot');
  advance(world, 6);
  world.harvestBed(1);
  world.seasonIndex = 1;
  world.seasonTime = 4;
  world.plantSeed(1, 'pumpkin');
  advance(world, 20);
  world.plantSeed(0, 'tomato');
  advance(world, 8);
  world.plantSeed(2, 'carrot');
  advance(world, 6);
  world.plantSeed(3, 'cabbage');
  advance(world, 1);
  freezeGardener(world, 1, 0.45);
  return { screen: SCREEN_PLAY, best: world.coins };
}
