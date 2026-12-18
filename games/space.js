'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W = 480, H = 640;
const startScreen = document.getElementById('startScreen');
const overlay = document.getElementById('overlay');
const overlaySub = document.getElementById('overlaySub');
const hudScore = document.getElementById('hudScore');
const hudBest = document.getElementById('hudBest');

let player, bullets, enemies, score, best, playing, keys = {};
let pointer = null;
let ticks = 0;
let previousTime = 0;
let elapsed = 0;
const sprites = {};
for (const [name, file] of Object.entries({
  ship: 'playerShip1_blue', raider: 'playerShip3_orange', beam: 'laserBlue01'
})) {
  const img = new Image();
  img.src = 'space-assets/' + file + '.png';
  sprites[name] = img;
  img.onload = () => { if (!playing) draw(); };
}
const stars = Array.from({length: 85}, () => ({
  x: Math.random() * W, y: Math.random() * H, depth: 0.35 + Math.random()
}));

function loadBest() {
  try { best = Number(localStorage.getItem('space_best')) || 0; } catch (_) { best = 0; }
  hudBest.textContent = best;
}

function reset() {
  player = { x: W / 2 - 25, y: H - 70, w: 50, h: 40 };
  pointer = null;
  previousTime = 0;
  elapsed = 0;
  bullets = [];
  enemies = [];
  score = 0;
  hudScore.textContent = '0';
  keys = {};
}

function spawnEnemy() {
  enemies.push({ x: Math.random() * (W - 44), y: -40, w: 44, h: 37, vy: 2 + Math.random() * 2 });
}

function start() {
  reset();
  playing = true;
  startScreen.classList.add('hidden');
  overlay.classList.remove('visible');
  spawnEnemy();
  requestAnimationFrame(loop);
}

function gameOver() {
  playing = false;
  if (score > best) {
    best = score;
    try { localStorage.setItem('space_best', String(best)); } catch (_) {}
    hudBest.textContent = best;
  }
  overlaySub.textContent = `Score: ${score} · Best: ${best}`;
  overlay.classList.add('visible');
}

function update() {
  if (!playing) return;
  if (keys.ArrowLeft || keys.a) player.x = Math.max(0, player.x - 6);
  if (keys.ArrowRight || keys.d) player.x = Math.min(W - player.w, player.x + 6);
  if ((keys[' '] || pointer !== null) && bullets.length < 8) {
    const last = bullets[bullets.length - 1];
    if (!last || last.y < player.y - 95) bullets.push({ x: player.x + player.w / 2 - 4, y: player.y - 24, w: 8, h: 26, vy: -10 });
  }
  bullets.forEach((b) => { b.y += b.vy; });
  bullets = bullets.filter((b) => b.y > -20);
  enemies.forEach((e) => { e.y += e.vy; });
  if (Math.random() < 0.03) spawnEnemy();
  for (let ei = enemies.length - 1; ei >= 0; ei--) {
    for (let bi = bullets.length - 1; bi >= 0; bi--) {
      const e = enemies[ei];
      const b = bullets[bi];
      if (b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
        enemies.splice(ei, 1);
        bullets.splice(bi, 1);
        score += 10;
        hudScore.textContent = score;
        break;
      }
    }
  }
  enemies = enemies.filter((e) => e.y < H + 40);
  enemies.forEach((e) => {
    if (e.x < player.x + player.w && e.x + e.w > player.x && e.y < player.y + player.h && e.y + e.h > player.y) gameOver();
  });
}

const sky = ctx.createLinearGradient(0, 0, W, H);
sky.addColorStop(0, '#080d25');
sky.addColorStop(0.55, '#162346');
sky.addColorStop(1, '#140e2c');

function paintSprite(image, object, inverted = false) {
  const {x, y, w, h} = object;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (inverted) ctx.rotate(Math.PI);
  if (image.complete && image.naturalWidth) {
    ctx.drawImage(image, -w / 2, -h / 2, w, h);
  } else {
    ctx.fillStyle = inverted ? '#fa784a' : '#67e8ff';
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(0, h / 3);
    ctx.lineTo(-w / 2, h / 2);
    ctx.fill();
  }
  ctx.restore();
}

function draw() {
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (const star of stars) {
    ctx.fillStyle = star.depth > 1 ? '#b6d7f9' : '#51648b';
    ctx.beginPath();
    ctx.arc(star.x, (star.y + ticks * star.depth) % H, star.depth, 0, 2 * Math.PI);
    ctx.fill();
  }
  paintSprite(sprites.ship, player);
  for (const enemy of enemies) paintSprite(sprites.raider, enemy, true);
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#30dfff';
  for (const bullet of bullets) paintSprite(sprites.beam, bullet);
  ctx.shadowBlur = 0;
}

function loop(time) {
  elapsed += previousTime ? Math.min(80, time - previousTime) : 0;
  previousTime = time;
  while (playing && elapsed >= 1000 / 60) {
    update();
    ticks++;
    elapsed -= 1000 / 60;
  }
  draw();
  if (playing) requestAnimationFrame(loop);
}

function steer(event) {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * W / rect.width;
  player.x = Math.max(0, Math.min(W - player.w, x - player.w / 2));
}
canvas.addEventListener('pointerdown', (event) => {
  if (!playing || pointer !== null) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
  steer(event);
});
canvas.addEventListener('pointermove', (event) => {
  if (event.pointerId === pointer) steer(event);
});
canvas.addEventListener('lostpointercapture', () => { pointer = null; });
window.addEventListener('blur', () => { keys = {}; pointer = null; });
window.addEventListener('keydown', (e) => {
  if (!playing || !['a', 'd', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) return;
  e.preventDefault();
  keys[e.key] = true;
});
window.addEventListener('keyup', (e) => { keys[e.key] = false; });
document.getElementById('startBtn').addEventListener('click', start);
document.getElementById('againBtn').addEventListener('click', start);
loadBest();
reset();
draw();
