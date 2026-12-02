// Sproutkeeper input: keyboard + mouse, both feeding the same one-shot
// actions the world understands. Movement is edge-triggered (one bed per
// key press) so the gardener never runs away from the player.
import { CROP_ORDER, bedRect } from './config.js';

export function createInput(canvas) {
  const state = {
    move: 0,           // -1 / 0 / 1, consumed by the loop each step
    plant: null,       // crop name to plant, or null
    water: false,
    harvest: false,
    clear: false,
    shoo: false,
    selectBed: null,
    start: false,      // start / restart
    pause: false,
    mute: false,
    pointer: { x: 0, y: 0 },
    selectedCrop: 'carrot',
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function bedAt(point) {
    for (let i = 0; i < 4; i += 1) {
      const r = bedRect(i);
      if (point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h) return i;
    }
    return null;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === 'arrowleft' || key === 'a') state.move = -1;
    else if (key === 'arrowright' || key === 'd') state.move = 1;
    else if (key === ' ') { state.water = true; state.start = true; event.preventDefault(); }
    else if (key === 'h') state.harvest = true;
    else if (key === 'c') state.clear = true;
    else if (key === 'x') state.shoo = true;
    else if (key === 'p') state.pause = true;
    else if (key === 'm') state.mute = true;
    else if (key === 'r' || key === 'enter') state.start = true;
    else if (['1', '2', '3', '4'].includes(key)) {
      state.selectedCrop = CROP_ORDER[Number(key) - 1];
      state.plant = state.selectedCrop;
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    state.pointer = canvasPoint(event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    state.pointer = point;
    const bed = bedAt(point);
    if (bed !== null) {
      state.selectBed = bed;
      // Clicking a ready bed harvests it; clicking any other bed waters it.
      state.harvest = true;
      state.water = true;
      state.start = true;
      return;
    }
    // Clicking a seed packet plants that crop in the current bed.
    // Packets start at panel y + 78 and are 92 px apart (see render.js).
    if (point.x >= 22 && point.x <= 186 && point.y >= 142) {
      const index = Math.floor((point.y - 142) / 92);
      if (index >= 0 && index < 4) {
        state.selectedCrop = CROP_ORDER[index];
        state.plant = state.selectedCrop;
      }
    }
    state.start = true;
  });

  // The loop takes the one-shot actions and clears them.
  state.consume = () => {
    const taken = {
      move: state.move,
      plant: state.plant,
      water: state.water,
      harvest: state.harvest,
      clear: state.clear,
      shoo: state.shoo,
      selectBed: state.selectBed,
      start: state.start,
      pause: state.pause,
      mute: state.mute,
    };
    state.move = 0;
    state.plant = null;
    state.water = false;
    state.harvest = false;
    state.clear = false;
    state.shoo = false;
    state.selectBed = null;
    state.start = false;
    state.pause = false;
    state.mute = false;
    return taken;
  };

  return state;
}
