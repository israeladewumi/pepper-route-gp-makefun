// Keyboard + mouse input. Arrows/WASD drive, SPACE uses the item,
// ENTER next race, C catalog, M medal wall, TAB next racer.
export const input = { up: false, down: false, left: false, right: false, item: false };
const pressed = new Set();

export function installInput(onAction) {
  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'arrowup' || key === 'w') input.up = true;
    if (key === 'arrowdown' || key === 's') input.down = true;
    if (key === 'arrowleft' || key === 'a') input.left = true;
    if (key === 'arrowright' || key === 'd') input.right = true;
    if (key === ' ') input.item = true;
    if (!pressed.has(key)) {
      pressed.add(key);
      onAction(key, event);
    }
  });
  window.addEventListener('keyup', event => {
    const key = event.key.toLowerCase();
    pressed.delete(key);
    if (key === 'arrowup' || key === 'w') input.up = false;
    if (key === 'arrowdown' || key === 's') input.down = false;
    if (key === 'arrowleft' || key === 'a') input.left = false;
    if (key === 'arrowright' || key === 'd') input.right = false;
    if (key === ' ') input.item = false;
  });
}

// Mouse: hold left/right half of the track to steer, click top to
// accelerate, double-click uses the item.
export function installMouse(canvas, onAction) {
  let lastClick = 0;
  canvas.addEventListener('pointerdown', event => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const now = performance.now();
    if (now - lastClick < 320) { input.item = true; setTimeout(() => { input.item = false; }, 120); }
    lastClick = now;
    if (y > 0.82) onAction('enter', event);
    else if (x < 0.36) input.left = true;
    else if (x > 0.64) input.right = true;
    else input.up = true;
  });
  const clear = () => { input.left = false; input.right = false; input.up = false; };
  canvas.addEventListener('pointerup', clear);
  canvas.addEventListener('pointerleave', clear);
}
