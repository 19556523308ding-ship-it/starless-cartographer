// Keyboard and mouse, translated into intentions the game loop reads.
// Held keys are state; one-shot presses queue up for the loop to drain.

export function createInput(canvas) {
  const held = new Set();
  const pressed = [];
  const mouse = { x: 0, y: 0, down: false, clicked: null, wheel: 0 };

  const GAME_KEYS = new Set([
    'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ',
    'w', 'a', 's', 'd', 'e', 'f', 'm', 'p', 'enter', 'escape',
    '1', '2', '3', 'shift',
  ]);

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (GAME_KEYS.has(key)) event.preventDefault();
    if (!event.repeat) pressed.push(key);
    held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => held.clear());

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x; mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x; mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = p;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    mouse.wheel += Math.sign(event.deltaY);
  }, { passive: false });

  return {
    held,
    mouse,
    thrustVector() {
      let x = 0, y = 0;
      if (held.has('a') || held.has('arrowleft')) x -= 1;
      if (held.has('d') || held.has('arrowright')) x += 1;
      if (held.has('w') || held.has('arrowup')) y -= 1;
      if (held.has('s') || held.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y);
      return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    drainPressed() {
      const out = pressed.slice();
      pressed.length = 0;
      return out;
    },
    takeClick() {
      const click = mouse.clicked;
      mouse.clicked = null;
      return click;
    },
    takeWheel() {
      const wheel = mouse.wheel;
      mouse.wheel = 0;
      return wheel;
    },
  };
}
