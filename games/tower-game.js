'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const { width, height } = canvas;
const startScreen = document.getElementById('startScreen');
const overlay = document.getElementById('overlay');
const floors = document.getElementById('hudFloors');
const highScore = document.getElementById('hudBest');
let best = 0;
try { best = Number(localStorage.getItem('tower_best')) || 0; } catch {}
highScore.textContent = best;

const art = {};
let blocks, moving, playing = false, phase, previousTime, frame;
function prepare() {
  blocks = [{ x: 56, y: height - 64, w: width - 112, h: 64 }];
  moving = { x: (width - 96) / 2, y: height - 188, w: 96, h: 48 };
  phase = 0;
  previousTime = null;
  floors.textContent = 0;
}

function paint(image, block, color) {
  if (image?.naturalWidth) ctx.drawImage(image, block.x, block.y, block.w, block.h);
  else {
    ctx.fillStyle = color;
    ctx.fillRect(block.x, block.y, block.w, block.h);
  }
}
function draw() {
  paint(art.skyBackground, { x: 0, y: 0, w: width, h: height }, '#496b98');
  const offset = Math.max(0, height / 2 - blocks.at(-1).y);
  ctx.save();
  ctx.translate(0, offset);
  blocks.forEach((block, index) => {
    if (block.y + offset < height) paint(index ? art.block : art.base, block, '#ad6651');
  });
  ctx.strokeStyle = '#354351';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(moving.x + moving.w / 2, -offset);
  ctx.lineTo(moving.x + moving.w / 2, moving.y);
  ctx.stroke();
  paint(art.block, moving, '#bd714d');
  ctx.restore();
}
function animate(time) {
  if (!playing) return;
  if (previousTime !== null) phase += Math.min(time - previousTime, 60) * .0024;
  previousTime = time;
  moving.x = (width - moving.w) * (1 + Math.sin(phase)) / 2;
  draw();
  frame = requestAnimationFrame(animate);
}
function start() {
  cancelAnimationFrame(frame);
  prepare();
  playing = true;
  startScreen.classList.add('hidden');
  overlay.classList.remove('visible');
  frame = requestAnimationFrame(animate);
}
function drop() {
  if (!playing) return;
  const top = blocks.at(-1);
  const left = Math.max(top.x, moving.x);
  const right = Math.min(top.x + top.w, moving.x + moving.w);
  if (right - left < 8) {
    playing = false;
    document.getElementById('overlaySub').textContent = 'Floors: ' + (blocks.length - 1) + ' / Best: ' + best;
    overlay.classList.add('visible');
    return;
  }
  const block = { x: left, y: top.y - moving.h, w: right - left, h: moving.h };
  blocks.push(block);
  floors.textContent = blocks.length - 1;
  if (blocks.length - 1 > best) {
    best = blocks.length - 1;
    highScore.textContent = best;
    try { localStorage.setItem('tower_best', String(best)); } catch {}
  }
  moving = { ...block, y: block.y - 124 };
  phase = block.x < width / 2 ? Math.PI / 2 : -Math.PI / 2;
  moving.x = phase > 0 ? width - moving.w : 0;
  draw();
}

prepare();
for (const name of ['skyBackground', 'block', 'base']) {
  const img = new Image();
  art[name] = img;
  img.onload = draw;
  img.src = 'tower-assets/' + name + '.png';
}
draw();
document.getElementById('startBtn').onclick = start;
document.getElementById('againBtn').onclick = start;
canvas.addEventListener('click', drop);
window.addEventListener('keydown', event => {
  if (event.repeat) return;
  if (event.code === 'Enter' && playing) {
    event.preventDefault();
    drop();
  } else if (event.code === 'Space' && overlay.classList.contains('visible')) {
    event.preventDefault();
    start();
  }
});
