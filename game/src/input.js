// Keyboard, mouse-steer and touch buttons, all feeding one input state.
export const input = { left: false, right: false, up: false, down: false, item: false, drift: false };
let itemQueued = false;
export const takeItemPress = () => { const v = itemQueued; itemQueued = false; return v; };

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ShiftLeft: 'drift', ShiftRight: 'drift',
};

export function bindInput(canvas, hooks) {
  addEventListener('keydown', (e) => {
    if (KEYS[e.code]) { input[KEYS[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { itemQueued = true; e.preventDefault(); }
    if (e.code === 'Enter') hooks.confirm();
    if (e.code === 'KeyR') hooks.restart();
    if (e.code === 'KeyP' || e.code === 'Escape') hooks.pause();
    if (e.code === 'KeyM') hooks.mute();
  });
  addEventListener('keyup', (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });

  // mouse: hold left/right half to steer, click = item
  let mouseSteer = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    mouseSteer = e.clientX < innerWidth / 2 ? -1 : 1;
    hooks.confirm();
  });
  addEventListener('pointerup', () => { mouseSteer = 0; });
  canvas.addEventListener('dblclick', () => { itemQueued = true; });

  // touch zones drawn by render.js: ◀ ▶ bottom-left, GAS/REM/ITEM bottom-right
  const touches = new Map();
  const zone = (x, y) => {
    const w = innerWidth, h = innerHeight;
    if (y < h * 0.62) return null;
    if (x < w * 0.16) return 'left';
    if (x < w * 0.32) return 'right';
    if (x > w * 0.86) return 'up';
    if (x > w * 0.72) return 'down';
    if (x > w * 0.58) return 'item';
    return null;
  };
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault(); hooks.confirm();
    for (const t of e.changedTouches) {
      const z = zone(t.clientX, t.clientY);
      touches.set(t.identifier, z);
      if (z === 'item') itemQueued = true;
      else if (z) input[z] = true;
    }
  }, { passive: false });
  const endTouch = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const z = touches.get(t.identifier);
      if (z && z !== 'item') input[z] = false;
      touches.delete(t.identifier);
    }
  };
  canvas.addEventListener('touchend', endTouch, { passive: false });
  canvas.addEventListener('touchcancel', endTouch, { passive: false });

  return { mouseSteer: () => mouseSteer };
}
