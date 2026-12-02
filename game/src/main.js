// Sproutkeeper boot + loop. Fixed 1/60 s steps, the gardener glides
// toward the selected bed, and ?shot=play|water|harvest|title&seed=1
// stages one frozen, deterministic frame for screenshots.
import { STEP, VIEW, bedCenterX } from './config.js';
import { World, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, draw } from './render.js';
import { createInput } from './input.js';
import { Sounds } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shotName = params.get('shot');
const world = new World(seed);
const input = createInput(canvas);
const sounds = new Sounds();

let screen = SCREEN_TITLE;
let best = 0;

function describe() {
  if (screen === SCREEN_TITLE) return 'Sproutkeeper title screen. Press Space or click to start gardening.';
  if (screen === SCREEN_OVER) return `The year is done. Final score ${world.coins} coins, ${world.totalHarvested} crops harvested. Press R to plant again.`;
  const season = world.yearDone ? 'Winter' : world.season.name;
  return `${season}, day ${world.day}. ${world.coins} coins, ${world.totalHarvested} crops harvested.`;
}

function announce() {
  if (statusEl) statusEl.textContent = describe();
}

if (shotName) {
  // Frozen screenshot frame: stage the scene once and draw it exactly
  // once, with no clock running, so the capture is stable.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  draw(ctx, world, screen, input.selectedCrop);
  announce();
} else {
  let last = performance.now();
  let acc = 0;
  let lastDesc = '';

  function frame(now) {
    const taken = input.consume();
    if (taken.mute) sounds.muted = !sounds.muted;
    if (taken.pause && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (taken.pause && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    if (taken.start && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      world.reset();
      screen = SCREEN_PLAY;
      sounds.unlock();
    }

    if (screen === SCREEN_PLAY) {
      acc += Math.min(0.1, (now - last) / 1000);
      while (acc >= STEP) {
        acc -= STEP;
        const events = world.step(STEP, taken);
        for (const event of events) sounds.play(event);
        if (events.includes(EVENT_OVER)) {
          screen = SCREEN_OVER;
          best = Math.max(best, world.coins);
          sounds.play('over');
        }
        taken.move = 0;
        taken.plant = null;
        taken.water = false;
        taken.harvest = false;
        taken.clear = false;
        taken.shoo = false;
        taken.selectBed = null;
      }
      // The gardener glides toward the selected bed.
      const target = bedCenterX(world.gardener.bed);
      world.gardener.x += (target - world.gardener.x) * Math.min(1, 0.12);
      if (Math.abs(target - world.gardener.x) < 1) world.gardener.x = target;
    }
    last = now;

    draw(ctx, world, screen, input.selectedCrop);
    const desc = describe();
    if (desc !== lastDesc) {
      lastDesc = desc;
      announce();
    }
    requestAnimationFrame(frame);
  }
  draw(ctx, world, screen, input.selectedCrop);
  announce();
  requestAnimationFrame(frame);
}
