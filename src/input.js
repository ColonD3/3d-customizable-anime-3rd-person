const KEY_BINDINGS = {
  forward: ["KeyW", "ArrowUp"],
  backward: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  up: ["Space"],
  down: ["ShiftLeft", "ShiftRight"],
  boost: ["ControlLeft"],
  jump: ["Space"],
  reset: ["KeyR"],
};

export function createInput() {
  const pressed = new Set();
  let jumpQueued = false;
  let resetQueued = false;

  function keyDown(event) {
    pressed.add(event.code);

    if (event.code === "Space") {
      jumpQueued = true;
      event.preventDefault();
    }

    if (event.code === "KeyR") {
      resetQueued = true;
    }
  }

  function keyUp(event) {
    pressed.delete(event.code);
  }

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", () => pressed.clear());

  return {
    get movement() {
      return {
        forward: hasAny(KEY_BINDINGS.forward, pressed),
        backward: hasAny(KEY_BINDINGS.backward, pressed),
        left: hasAny(KEY_BINDINGS.left, pressed),
        right: hasAny(KEY_BINDINGS.right, pressed),
        up: hasAny(KEY_BINDINGS.up, pressed),
        down: hasAny(KEY_BINDINGS.down, pressed),
        boost: hasAny(KEY_BINDINGS.boost, pressed),
      };
    },

    consumeJump() {
      const value = jumpQueued;
      jumpQueued = false;
      return value;
    },

    consumeReset() {
      const value = resetQueued;
      resetQueued = false;
      return value;
    },

    dispose() {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    },
  };
}

function hasAny(keys, pressed) {
  return keys.some((key) => pressed.has(key));
}
