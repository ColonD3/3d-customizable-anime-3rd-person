const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const menu = document.querySelector("#menu");
const startButton = document.querySelector("#start-button");
const coinCountEl = document.querySelector("#coin-count");
const timeCountEl = document.querySelector("#time-count");
const runStateEl = document.querySelector("#run-state");
const statusEl = document.querySelector("#status");

const GRAVITY = 2200;
const MOVE_SPEED = 360;
const JUMP_SPEED = 760;
const FRICTION = 0.84;

const world = {
  width: 2800,
  height: 900,
  groundY: 760,
};

let running = false;
let victory = false;
let startTime = 0;
let totalCoins = 0;
let collectedCoins = 0;
let lastTime = 0;
let cameraX = 0;

const keys = new Set();
const player = {
  x: 110,
  y: 560,
  w: 42,
  h: 58,
  vx: 0,
  vy: 0,
  onGround: false,
};

const platforms = [
  { x: 0, y: 700, w: 580, h: 60 },
  { x: 630, y: 620, w: 240, h: 40 },
  { x: 920, y: 555, w: 250, h: 40 },
  { x: 1240, y: 660, w: 260, h: 40 },
  { x: 1540, y: 575, w: 260, h: 40 },
  { x: 1860, y: 500, w: 250, h: 40 },
  { x: 2170, y: 610, w: 320, h: 40 },
  { x: 2520, y: 700, w: 280, h: 60 },
  { x: 0, y: 820, w: 2800, h: 80 },
];

const coins = [
  { x: 220, y: 640, r: 14, collected: false },
  { x: 470, y: 640, r: 14, collected: false },
  { x: 710, y: 560, r: 14, collected: false },
  { x: 1010, y: 495, r: 14, collected: false },
  { x: 1320, y: 600, r: 14, collected: false },
  { x: 1620, y: 515, r: 14, collected: false },
  { x: 1940, y: 440, r: 14, collected: false },
  { x: 2270, y: 550, r: 14, collected: false },
  { x: 2630, y: 640, r: 14, collected: false },
];

const flag = { x: 2680, y: 620, w: 28, h: 140 };
totalCoins = coins.length;

startButton.addEventListener("click", startGame);
window.addEventListener("keydown", onKeyDown);
window.addEventListener("keyup", onKeyUp);
window.addEventListener("resize", resize);
resize();
resetGame();
draw(0);

function startGame() {
  if (!running) {
    running = true;
    startTime = performance.now();
    lastTime = startTime;
    menu.classList.add("hidden");
    runStateEl.textContent = "Running";
    statusEl.textContent = "Grab fireflies, climb the route, and reach the den.";
    requestAnimationFrame(loop);
  }
}

function resetGame() {
  running = false;
  victory = false;
  startTime = 0;
  collectedCoins = 0;
  player.x = 110;
  player.y = 560;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  for (const coin of coins) {
    coin.collected = false;
  }
  updateHud();
  statusEl.textContent = "Collect every firefly and reach the den.";
  menu.classList.remove("hidden");
}

function onKeyDown(event) {
  keys.add(event.code);
  if (event.code === "KeyR") {
    resetGame();
  }
  if ((event.code === "Space" || event.code === "ArrowUp" || event.code === "KeyW") && !event.repeat) {
    if (!running) {
      startGame();
    }
  }
}

function onKeyUp(event) {
  keys.delete(event.code);
}

function loop(now) {
  const delta = Math.min(0.032, (now - lastTime) / 1000);
  lastTime = now;
  update(delta, now);
  draw(now);
  if (running) {
    requestAnimationFrame(loop);
  }
}

function update(delta, now) {
  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  const jump = keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW");

  if (left) player.vx -= MOVE_SPEED * delta;
  if (right) player.vx += MOVE_SPEED * delta;
  if (!left && !right) player.vx *= FRICTION;

  player.vx = clamp(player.vx, -MOVE_SPEED, MOVE_SPEED);

  if (jump && player.onGround) {
    player.vy = -JUMP_SPEED;
    player.onGround = false;
  }

  player.vy += GRAVITY * delta;
  player.x += player.vx * delta;
  resolveHorizontal();

  player.y += player.vy * delta;
  player.onGround = false;
  resolveVertical();

  player.x = clamp(player.x, 0, world.width - player.w);
  if (player.y > world.height + 200) {
    respawn();
  }

  for (const coin of coins) {
    if (!coin.collected && circleRectOverlap(coin.x, coin.y, coin.r, player)) {
      coin.collected = true;
      collectedCoins += 1;
    }
  }

  if (circleRectOverlap(flag.x + flag.w * 0.5, flag.y + 40, 70, player) && collectedCoins === totalCoins) {
    victory = true;
    running = false;
    runStateEl.textContent = "Complete";
    statusEl.textContent = "All fireflies collected. The den is waiting.";
    menu.classList.remove("hidden");
  }

  cameraX = clamp(player.x + player.w * 0.5 - canvas.width / 2, 0, world.width - canvas.width);
  updateHud(now);
}

function resolveHorizontal() {
  for (const platform of platforms) {
    if (!rectOverlap(player, platform)) continue;
    if (player.vx > 0) {
      player.x = platform.x - player.w;
    } else if (player.vx < 0) {
      player.x = platform.x + platform.w;
    }
    player.vx = 0;
  }
}

function resolveVertical() {
  for (const platform of platforms) {
    if (!rectOverlap(player, platform)) continue;
    if (player.vy > 0) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else if (player.vy < 0) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    }
  }
}

function respawn() {
  player.x = 110;
  player.y = 560;
  player.vx = 0;
  player.vy = 0;
  runStateEl.textContent = "Retry";
    statusEl.textContent = "You slipped. Try the jungle route again.";
}

function updateHud(now) {
  coinCountEl.textContent = `${collectedCoins} / ${totalCoins}`;
  const elapsed = startTime ? (now - startTime) / 1000 : 0;
  timeCountEl.textContent = `${elapsed.toFixed(1)}s`;
}

function draw(now) {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const w = canvas.width / dpr;
  const h = canvas.height / dpr;
  ctx.clearRect(0, 0, w, h);

  drawSky(w, h);
  ctx.save();
  ctx.translate(-cameraX, 0);
  drawParallaxBackground();
  drawPlatforms();
  drawCoins(now);
  drawFlag(now);
  drawPlayer(now);
  ctx.restore();

  if (!running && !victory) {
    drawHint(w, h);
  }
}

function drawSky(w, h) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, "#173c28");
  gradient.addColorStop(0.52, "#0d2417");
  gradient.addColorStop(1, "#06100a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawParallaxBackground() {
  ctx.fillStyle = "rgba(12, 54, 28, 0.45)";
  for (let i = 0; i < 18; i += 1) {
    const x = (i * 240 + (cameraX * 0.12)) % (world.width + 240) - 120;
    const trunkHeight = 220 + (i % 3) * 40;
    ctx.fillRect(x + 30, 150, 16, trunkHeight);
    ctx.beginPath();
    ctx.arc(x + 38, 145, 46, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlatforms() {
  for (const platform of platforms) {
    ctx.fillStyle = platform.y >= 800 ? "#17351f" : "#35502b";
    roundRect(platform.x, platform.y, platform.w, platform.h, 10, true);
    ctx.fillStyle = "rgba(255, 198, 87, 0.16)";
    roundRect(platform.x, platform.y + 4, platform.w, 6, 4, true);
  }
}

function drawCoins(now) {
  for (const coin of coins) {
    if (coin.collected) continue;
    const pulse = 1 + Math.sin(now / 180 + coin.x * 0.01) * 0.08;
    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#ffe66b";
    ctx.beginPath();
    ctx.moveTo(0, -coin.r);
    ctx.quadraticCurveTo(coin.r * 0.95, -coin.r * 0.15, coin.r * 0.4, coin.r * 0.9);
    ctx.quadraticCurveTo(0, coin.r * 0.55, -coin.r * 0.4, coin.r * 0.9);
    ctx.quadraticCurveTo(-coin.r * 0.95, -coin.r * 0.15, 0, -coin.r);
    ctx.fill();
    ctx.strokeStyle = "#fff2a7";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawFlag(now) {
  ctx.fillStyle = "#d6c4a2";
  ctx.fillRect(flag.x, flag.y, 6, flag.h);
  ctx.fillStyle = collectedCoins === totalCoins ? "#8af0b6" : "#f5a35f";
  const wobble = Math.sin(now / 180) * 5;
  ctx.beginPath();
  ctx.moveTo(flag.x + 6, flag.y + 16);
  ctx.lineTo(flag.x + 6 + 46, flag.y + 28 + wobble);
  ctx.lineTo(flag.x + 6, flag.y + 44);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(now) {
  const bob = player.onGround ? Math.sin(now / 120) * 2 : 0;
  const x = player.x;
  const y = player.y + bob;

  ctx.fillStyle = "#d97b21";
  roundRect(x + 4, y + 8, 34, 34, 16, true);
  roundRect(x + 9, y + 32, 24, 24, 12, true);

  ctx.fillStyle = "#1f120a";
  roundRect(x + 2, y + 14, 10, 16, 6, true);
  roundRect(x + 30, y + 14, 10, 16, 6, true);
  roundRect(x + 8, y + 48, 8, 12, 4, true);
  roundRect(x + 24, y + 48, 8, 12, 4, true);

  ctx.fillStyle = "#fff0d6";
  roundRect(x + 10, y + 14, 22, 20, 10, true);
  roundRect(x + 16, y + 38, 10, 12, 5, true);

  ctx.fillStyle = "#1e130a";
  ctx.beginPath();
  ctx.arc(x + 16, y + 22, 2.4, 0, Math.PI * 2);
  ctx.arc(x + 28, y + 22, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5a2f10";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 17, y + 30);
  ctx.quadraticCurveTo(x + 21, y + 34 + bob, x + 25, y + 30);
  ctx.stroke();

  ctx.strokeStyle = "#20120a";
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i += 1) {
    const offset = i * 6;
    ctx.beginPath();
    ctx.moveTo(x + 12 + offset, y + 12);
    ctx.lineTo(x + 16 + offset, y + 4);
    ctx.stroke();
  }
}

function drawHint(w, h) {
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  roundRect(w / 2 - 170, h - 92, 340, 52, 16, true);
  ctx.fillStyle = "#f3f7fb";
  ctx.font = "600 18px Avenir Next, Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Press Space or click Start Trek to play", w / 2, h - 60);
}

function circleRectOverlap(cx, cy, r, rect) {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= r * r;
}

function rectOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function roundRect(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function resize() {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
