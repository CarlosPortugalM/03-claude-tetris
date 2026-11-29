'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

// ---- Skins visuales ----
// Cada skin define su paleta (índice 0–7, 0 = vacío), rejilla y fondo del canvas
// (null = usar los del tema claro/oscuro) y su propia función de dibujo de bloques.

// Rectángulo redondeado con fallback manual (arcTo) para navegadores sin roundRect.
function roundRectPath(context, x, y, w, h, r) {
  context.beginPath();
  if (typeof context.roundRect === 'function') {
    context.roundRect(x, y, w, h, r);
    return;
  }
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

// Patrón determinista de la textura pixel art (6×6 sub-píxeles):
// 1 = luz, -1 = sombra, 0 = color base.
const PIXEL_PATTERN = [
  [ 1,  1,  1,  1,  1,  0],
  [ 1,  0,  0,  0,  0, -1],
  [ 1,  0,  1,  0,  0, -1],
  [ 1,  0,  0,  0,  0, -1],
  [ 1,  0,  0,  0, -1, -1],
  [ 0, -1, -1, -1, -1, -1],
];

const SKINS = {
  retro: {
    name: 'Retro',
    colors: [
      null,
      '#4dd0e1', // I - cyan
      '#ffd54f', // O - yellow
      '#ba68c8', // T - purple
      '#81c784', // S - green
      '#e57373', // Z - red
      '#90caf9', // J - azul pálido
      '#ffb74d', // L - orange
    ],
    grid: null,
    bg: null,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = this.colors[colorIndex];
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // highlight
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.globalAlpha = 1;
    },
  },

  neon: {
    name: 'Neon',
    colors: [
      null,
      '#00f0ff', // I
      '#fff200', // O
      '#d600ff', // T
      '#39ff14', // S
      '#ff073a', // Z
      '#2d7bff', // J
      '#ff8c00', // L
    ],
    grid: '#14142a',
    bg: '#000000',
    drawBlock(context, x, y, colorIndex, size, alpha) {
      const color = this.colors[colorIndex];
      const px = x * size + 2, py = y * size + 2, s = size - 4;
      const a = alpha ?? 1;
      context.globalAlpha = a;
      if (a < 1) {
        // ghost: solo contorno, sin glow (se vería borroso)
        context.strokeStyle = color;
        context.lineWidth = 1.5;
        context.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
        context.globalAlpha = 1;
        return;
      }
      context.shadowColor = color;
      context.shadowBlur = size / 3;
      context.fillStyle = color;
      context.globalAlpha = 0.35;
      context.fillRect(px, py, s, s);
      context.globalAlpha = 1;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px + 1, py + 1, s - 2, s - 2);
      context.shadowBlur = 0;
      // núcleo brillante
      context.fillStyle = 'rgba(255,255,255,0.55)';
      context.fillRect(px + s / 2 - 2, py + s / 2 - 2, 4, 4);
      context.shadowColor = 'transparent';
    },
  },

  pastel: {
    name: 'Pastel',
    colors: [
      null,
      '#a8e6ef', // I
      '#fdf1a7', // O
      '#d9b8f0', // T
      '#b9e8c1', // S
      '#f7b5b5', // Z
      '#b5cdf7', // J
      '#fcd2a8', // L
    ],
    grid: null,
    bg: null,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      const px = x * size + 2, py = y * size + 2, s = size - 4;
      const r = Math.max(2, size / 5);
      context.globalAlpha = alpha ?? 1;
      roundRectPath(context, px, py, s, s, r);
      context.fillStyle = this.colors[colorIndex];
      context.fill();
      context.strokeStyle = 'rgba(0,0,0,0.12)';
      context.lineWidth = 1;
      context.stroke();
      // brillo suave arriba-izquierda
      roundRectPath(context, px + 3, py + 3, s / 2, s / 4, r / 2);
      context.fillStyle = 'rgba(255,255,255,0.5)';
      context.fill();
      context.globalAlpha = 1;
    },
  },

  pixel: {
    name: 'Pixel art',
    colors: [
      null,
      '#3cbcfc', // I
      '#f8b800', // O
      '#b53cfc', // T
      '#58d854', // S
      '#e40058', // Z
      '#0058f8', // J
      '#fc7460', // L
    ],
    grid: null,
    bg: null,
    drawBlock(context, x, y, colorIndex, size, alpha) {
      const n = PIXEL_PATTERN.length;
      const sub = size / n;
      const ox = x * size, oy = y * size;
      context.globalAlpha = alpha ?? 1;
      context.fillStyle = this.colors[colorIndex];
      context.fillRect(ox, oy, size, size);
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const v = PIXEL_PATTERN[r][c];
          if (!v) continue;
          context.fillStyle = v > 0 ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.35)';
          context.fillRect(ox + c * sub, oy + r * sub, Math.ceil(sub), Math.ceil(sub));
        }
      }
      context.globalAlpha = 1;
    },
  },
};

const SKIN_KEY = 'tetris-skin';
let skin = SKINS.retro;
// Referencia mutable a la paleta de la skin activa.
let COLORS = skin.colors;

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const T_TYPE = 3;

const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];   // T-spin sin líneas, single, double, triple
const PC_SCORES = [0, 800, 1200, 1800, 2000];  // bonus extra por Perfect Clear
const B2B_FACTOR = 1.5;                         // Tetris / T-spin consecutivos
const LINE_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];

const BANNER_MS = 1400;
const FLASH_MS = 300;
const PARTICLE_MS = 900;
const WILD_MS = 500;

// ---- Power-ups ----
const POWERUP_EVERY = 5;        // cada N líneas la siguiente pieza trae un power-up
const FREEZE_MS = 5000;
const POWER_BLOCK_POINTS = 10;  // × nivel por cada bloque destruido (Bomba / Tinte)
const POWERS = ['bomb', 'ray', 'tint', 'gravity', 'freeze'];
const POWER_INFO = {
  bomb:    { name: 'BOMBA',     icon: '💣', color: '#ff7043' },
  ray:     { name: 'RAYO',      icon: '⚡', color: '#fff176' },
  tint:    { name: 'TINTE',     icon: '🎨', color: '#f06292' },
  gravity: { name: 'GRAVEDAD',  icon: '🌀', color: '#9575cd' },
  freeze:  { name: 'CONGELAR',  icon: '❄', color: '#81d4fa' },
};

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const comboEl = document.getElementById('combo');
const b2bEl = document.getElementById('b2b');
const powerEl = document.getElementById('power-info');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeBtn = document.getElementById('theme-btn');
const pauseMenu = document.getElementById('pause-menu');
const controlsView = document.getElementById('controls-view');
const startLevelEl = document.getElementById('start-level-value');
const menuItems = Array.from(pauseMenu.querySelectorAll('.menu-item'));
const levelArrows = Array.from(pauseMenu.querySelectorAll('.level-arrow'));
const skinSelect = document.getElementById('skin-select');
const THEME_KEY = 'tetris-theme';
const START_LEVEL_KEY = 'tetris-start-level';
const MIN_START_LEVEL = 1;
const MAX_START_LEVEL = 10;
let gridColor = '#22222e';

// ---- Records (localStorage) ----
const RECORDS_KEY = 'tetris-records';
const BESTS_KEY = 'tetris-bests';
const LAST_NAME_KEY = 'tetris-last-name';
const MAX_RECORDS = 5;
const NAME_MAX = 12;
const DEFAULT_NAME = 'Anónimo';

const overlayBox = overlay.querySelector('.overlay-box');
const recordsSection = document.getElementById('records-section');
const newRecordEl = document.getElementById('new-record');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('name-input');
const recordsBody = document.getElementById('records-body');
const recordsEmpty = document.getElementById('records-empty');
const bestComboEl = document.getElementById('best-combo');
const bestLinesEl = document.getElementById('best-lines');
const resetRecordsBtn = document.getElementById('reset-records-btn');
const playBtn = document.getElementById('play-btn');

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;
// Combo / bonus
let combo, b2b, lastRotate;
let maxCombo;             // mejor combo de la partida (para la tabla de records)
let onStartScreen;        // pantalla de inicio visible (la partida no ha empezado)
let pendingRecord;        // récord de la partida terminada aún sin nombre (o null)
let highlightIndex;       // fila a resaltar en la tabla (-1 = ninguna)
// Power-ups
let powerPending, freezeMs;
// Efectos visuales
let banner, flashes, particles, shake, wildFx;
// Menú de pausa: vista actual ('main' | 'controls') y opción seleccionada.
let menuView, menuIndex;
// Teclas que seguían pulsadas al reanudar: se ignoran hasta su keyup.
let resumeBlock;
// Preferencia persistente (no se reinicia en init(): es lo que init() usa).
let startLevel = MIN_START_LEVEL;
const keysDown = new Set();

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 7) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      lastRotate = true;
      return;
    }
  }
}

// ---- T-spin (regla de las 3 esquinas) ----
function cellBlocked(x, y) {
  if (x < 0 || x >= COLS || y >= ROWS) return true; // paredes y suelo cuentan
  if (y < 0) return false;
  return board[y][x] !== 0;
}

function isTSpin() {
  if (current.type !== T_TYPE || !lastRotate) return false;
  const { x, y } = current; // la T vive en una matriz 3×3; su centro es (x+1, y+1)
  const corners = [[x, y], [x + 2, y], [x, y + 2], [x + 2, y + 2]];
  return corners.filter(([cx, cy]) => cellBlocked(cx, cy)).length >= 3;
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines(tspin) {
  const fullRows = [];
  for (let r = 0; r < ROWS; r++)
    if (board[r].every(v => v !== 0)) fullRows.push(r);
  const n = fullRows.length;

  if (!n) {
    combo = 0; // una pieza fijada sin limpiar rompe el combo (pero no el B2B)
    if (tspin) {
      const pts = TSPIN_SCORES[0] * level;
      score += pts;
      showBanner([{ text: 'T-SPIN', color: COLORS[T_TYPE], size: 30 }, { text: `+${pts}`, color: '#fff', size: 20 }]);
      sfx.tspin(0);
    }
    updateHUD();
    return;
  }

  spawnClearEffects(fullRows);
  board = board.filter(row => !row.every(v => v !== 0));
  while (board.length < ROWS) board.unshift(new Array(COLS).fill(0));

  combo++;
  if (combo > maxCombo) maxCombo = combo;
  const difficult = n === 4 || tspin;
  const b2bBonus = difficult && b2b;
  let base = tspin ? TSPIN_SCORES[n] : LINE_SCORES[n];
  if (b2bBonus) base *= B2B_FACTOR;
  let points = Math.round(base * level * combo);
  const perfect = board.every(row => row.every(v => v === 0));
  if (perfect) points += PC_SCORES[n] * level;
  b2b = difficult; // un clear "fácil" (1–3 líneas sin T-spin) rompe la cadena B2B

  score += points;
  if (Math.floor((lines + n) / POWERUP_EVERY) > Math.floor(lines / POWERUP_EVERY)) powerPending = true;
  lines += n;
  level = startLevel + Math.floor(lines / 10);
  dropInterval = intervalForLevel(level);

  // Texto del banner
  const msg = [];
  if (b2bBonus) msg.push({ text: 'BACK-TO-BACK', color: '#ff8a65', size: 18 });
  if (tspin) msg.push({ text: `T-SPIN ${LINE_NAMES[n]}`, color: COLORS[T_TYPE], size: 28 });
  else if (n === 4) msg.push({ text: 'TETRIS', color: COLORS[1], size: 34 });
  else msg.push({ text: LINE_NAMES[n], color: '#e0e0e0', size: 22 });
  if (combo >= 2) msg.push({ text: `COMBO x${combo}`, color: '#ffd54f', size: 22 + Math.min(combo, 8) * 2 });
  if (perfect) msg.push({ text: 'PERFECT CLEAR', color: '#f06292', size: 26 });
  msg.push({ text: `+${points.toLocaleString()}`, color: '#fff', size: 20 });
  showBanner(msg);

  // Sacudida proporcional a la jugada
  if (perfect) startShake(8, 500);
  else if (n === 4 || tspin) startShake(5, 300);
  else if (combo >= 3) startShake(2 + Math.min(combo, 6) * 0.5, 200);

  // Sonido
  if (perfect) sfx.perfect();
  else if (tspin) sfx.tspin(n);
  else if (n === 4) sfx.tetris();
  else sfx.clear(n);
  if (combo >= 2) sfx.combo(combo);
  if (b2bBonus) sfx.b2b();

  updateHUD();
  pulse(comboEl);
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  if (gy > current.y) lastRotate = false;
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    lastRotate = false;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  const tspin = isTSpin(); // comprobar antes de fijar
  merge();
  if (current.power) applyPower(current); // muta el tablero antes de contar líneas
  clearLines(tspin);
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (powerPending) {
    next.power = POWERS[Math.floor(Math.random() * POWERS.length)];
    powerPending = false;
  }
  lastRotate = false;
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
  updateHUD();
}

// ---- Power-ups ----
function pieceCells(piece) {
  const cells = [];
  for (let r = 0; r < piece.shape.length; r++)
    for (let c = 0; c < piece.shape[r].length; c++)
      if (piece.shape[r][c]) cells.push({ x: piece.x + c, y: piece.y + r });
  return cells;
}

function pieceCenter(cells) {
  const cx = cells.reduce((s, p) => s + p.x, 0) / cells.length;
  const cy = cells.reduce((s, p) => s + p.y, 0) / cells.length;
  return { cx, cy };
}

// Los bloques de cada columna caen al fondo eliminando huecos
function compactColumns() {
  for (let c = 0; c < COLS; c++) {
    const stack = [];
    for (let r = ROWS - 1; r >= 0; r--) if (board[r][c]) stack.push(board[r][c]);
    for (let r = ROWS - 1, i = 0; r >= 0; r--, i++) board[r][c] = stack[i] || 0;
  }
}

// Borra las celdas indicadas (con partículas) y devuelve cuántos bloques destruyó
function destroyCells(cells) {
  const hit = cells.filter(({ x, y }) => x >= 0 && x < COLS && y >= 0 && y < ROWS && board[y][x]);
  burstCells(hit.map(({ x, y }) => ({ x, y, color: COLORS[board[y][x]] })));
  for (const { x, y } of hit) board[y][x] = 0;
  return hit.length;
}

function applyPower(piece) {
  const info = POWER_INFO[piece.power];
  const cells = pieceCells(piece);
  let destroyed = 0;

  switch (piece.power) {
    case 'bomb': {
      const { cx, cy } = pieceCenter(cells);
      const bx = Math.round(cx), by = Math.round(cy);
      const area = [];
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) area.push({ x: bx + dx, y: by + dy });
      destroyed = destroyCells(area);
      startShake(9, 450);
      sfx.bomb();
      break;
    }
    case 'ray': {
      const row = Math.max(...cells.map(p => p.y).filter(y => y >= 0 && y < ROWS));
      if (Number.isFinite(row)) board[row].fill(piece.type); // clearLines la cuenta como línea
      startShake(3, 200);
      sfx.ray();
      break;
    }
    case 'tint': {
      const counts = new Array(COLORS.length).fill(0);
      for (const row of board) for (const v of row) if (v) counts[v]++;
      const color = counts.indexOf(Math.max(...counts));
      const now = performance.now();
      const targets = [];
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          if (board[r][c] === color) targets.push({ x: c, y: r });
      wildFx = targets.map(p => ({ ...p, born: now }));
      destroyed = destroyCells(targets);
      compactColumns();
      sfx.tint();
      break;
    }
    case 'gravity':
      compactColumns();
      startShake(4, 300);
      sfx.gravity();
      break;
    case 'freeze':
      freezeMs = FREEZE_MS;
      sfx.freeze();
      break;
  }

  const msg = [{ text: `${info.icon} ${info.name}`, color: info.color, size: 28 }];
  if (destroyed) {
    const pts = destroyed * POWER_BLOCK_POINTS * level;
    score += pts;
    msg.push({ text: `+${pts.toLocaleString()}`, color: '#fff', size: 18 });
  }
  showBanner(msg);
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  comboEl.textContent = combo >= 2 ? `x${combo}` : '—';
  comboEl.classList.toggle('active', combo >= 2);
  b2bEl.classList.toggle('hidden', !b2b);
  if (!next) return;
  let text, active = false;
  if (current && current.power) { const i = POWER_INFO[current.power]; text = `${i.icon} ${i.name}`; active = true; }
  else if (next.power) { const i = POWER_INFO[next.power]; text = `${i.icon} siguiente`; active = true; }
  else { const left = POWERUP_EVERY - (lines % POWERUP_EVERY); text = `en ${left} línea${left === 1 ? '' : 's'}`; }
  powerEl.textContent = text;
  powerEl.classList.toggle('active', active);
}

function pulse(el) {
  el.classList.remove('pulse');
  void el.offsetWidth; // forzar reflow para reiniciar la animación
  el.classList.add('pulse');
}

// ---- Efectos visuales ----
function showBanner(msgLines) {
  const now = performance.now();
  // si ya hay un banner de esta misma jugada (p. ej. power-up + líneas), se anexa
  if (banner && now - banner.born < 50) banner.lines.push(...msgLines);
  else banner = { lines: msgLines, born: now };
}

function burstCells(cells) {
  const now = performance.now();
  for (const { x, y, color } of cells) {
    particles.push({
      x: x * BLOCK + BLOCK / 2,
      y: y * BLOCK + BLOCK / 2,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -Math.random() * 0.45 - 0.1,
      color,
      size: 3 + Math.random() * 4,
      born: now,
    });
  }
}

function startShake(mag, ms) {
  shake = { mag, until: performance.now() + ms, ms };
}

function spawnClearEffects(rows) {
  const now = performance.now();
  for (const r of rows) {
    flashes.push({ row: r, born: now });
    burstCells(board[r].map((v, c) => ({ x: c, y: r, color: COLORS[v] })));
  }
}

// Brillo + icono sobre una pieza con power-up.
// live = true en la pieza que cae (pulso animado y destellos); false en la vista previa (brillo fijo).
function drawPowerMark(context, piece, ox, oy, size, now, live) {
  const info = POWER_INFO[piece.power];
  const wave = live ? 0.5 + 0.5 * Math.sin(now / 140) : 1; // 0..1
  const cells = [];
  for (let r = 0; r < piece.shape.length; r++)
    for (let c = 0; c < piece.shape[r].length; c++)
      if (piece.shape[r][c]) cells.push([ox + c, oy + r]);
  const cx = (cells.reduce((s, p) => s + p[0], 0) / cells.length + 0.5) * size;
  const cy = (cells.reduce((s, p) => s + p[1], 0) / cells.length + 0.5) * size;

  context.save();
  context.shadowColor = info.color;

  // velo de color sobre los bloques
  context.fillStyle = info.color;
  context.globalAlpha = 0.18 + 0.22 * wave;
  for (const [x, y] of cells) context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);

  // borde luminoso
  context.strokeStyle = info.color;
  context.lineWidth = 3;
  context.shadowBlur = 12 + 12 * wave;
  context.globalAlpha = 0.75 + 0.25 * wave;
  for (const [x, y] of cells) context.strokeRect(x * size + 2.5, y * size + 2.5, size - 5, size - 5);

  // destellos alrededor de la pieza (solo en la que cae)
  if (live) {
    context.shadowBlur = 8;
    context.fillStyle = '#ffffff';
    const tick = Math.floor(now / 160);
    for (let i = 0; i < 5; i++) {
      const h = Math.sin((tick + i * 7.31) * 12.9898) * 43758.5453; // pseudoaleatorio estable por tick
      const rnd = h - Math.floor(h);
      const [x, y] = cells[Math.floor(rnd * cells.length)];
      const px = (x + ((rnd * 7.7) % 1)) * size;
      const py = (y + ((rnd * 13.3) % 1)) * size;
      const s = 2 + ((rnd * 31) % 1) * 3;
      context.globalAlpha = 0.5 + 0.5 * wave;
      context.fillRect(px - s, py - 0.75, s * 2, 1.5); // estrella de 4 puntas
      context.fillRect(px - 0.75, py - s, 1.5, s * 2);
    }
  }

  // icono con latido
  context.globalAlpha = 1;
  context.shadowBlur = 10;
  context.font = `${Math.round(size * (0.7 + 0.12 * wave))}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(info.icon, cx, cy);
  context.restore();
}

// Contorno de la sombra (ghost) con el color del power-up
function drawPowerGhost(piece, gy) {
  const info = POWER_INFO[piece.power];
  ctx.save();
  ctx.strokeStyle = info.color;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  for (let r = 0; r < piece.shape.length; r++)
    for (let c = 0; c < piece.shape[r].length; c++)
      if (piece.shape[r][c])
        ctx.strokeRect((piece.x + c) * BLOCK + 2.5, (gy + r) * BLOCK + 2.5, BLOCK - 5, BLOCK - 5);
  ctx.restore();
}

function drawEffects(now) {
  // comodines del Tinte: bloques blancos que se desvanecen
  wildFx = wildFx.filter(w => now - w.born < WILD_MS);
  for (const w of wildFx) {
    const t = (now - w.born) / WILD_MS;
    ctx.globalAlpha = 0.9 * (1 - t);
    ctx.fillStyle = `hsl(${(w.x * 36 + w.y * 18 + now / 3) % 360}, 90%, 75%)`;
    ctx.fillRect(w.x * BLOCK + 1, w.y * BLOCK + 1, BLOCK - 2, BLOCK - 2);
  }
  ctx.globalAlpha = 1;

  // congelación activa: velo azul + cuenta atrás
  if (freezeMs > 0) {
    ctx.fillStyle = 'rgba(129, 212, 250, 0.12)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = '800 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    const label = `❄ ${(freezeMs / 1000).toFixed(1)}s`;
    ctx.strokeText(label, canvas.width / 2, 10);
    ctx.fillStyle = POWER_INFO.freeze.color;
    ctx.fillText(label, canvas.width / 2, 10);
  }

  // destello de filas eliminadas
  flashes = flashes.filter(f => now - f.born < FLASH_MS);
  for (const f of flashes) {
    ctx.globalAlpha = 0.7 * (1 - (now - f.born) / FLASH_MS);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, f.row * BLOCK, COLS * BLOCK, BLOCK);
  }

  // partículas (posición analítica: x0 + v·t, y0 + v·t + ½·g·t²)
  particles = particles.filter(p => now - p.born < PARTICLE_MS);
  for (const p of particles) {
    const t = now - p.born;
    ctx.globalAlpha = 1 - t / PARTICLE_MS;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x + p.vx * t, p.y + p.vy * t + 0.0008 * t * t, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // banner de texto
  if (banner) {
    const t = now - banner.born;
    if (t > BANNER_MS) { banner = null; return; }
    const k = t / BANNER_MS;
    const scale = t < 120 ? 0.6 + 0.4 * (t / 120) : 1;
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const totalH = banner.lines.reduce((h, l) => h + l.size + 6, 0);
    let y = canvas.height * 0.4 - totalH / 2 - k * 30;
    for (const l of banner.lines) {
      const size = Math.round(l.size * scale);
      y += (l.size + 6) / 2;
      ctx.font = `800 ${size}px system-ui, -apple-system, sans-serif`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.strokeText(l.text, canvas.width / 2, y);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, canvas.width / 2, y);
      y += (l.size + 6) / 2;
    }
    ctx.globalAlpha = 1;
  }
}

// ---- Sonido (Web Audio, sintetizado) ----
let audioCtx = null;
let muted = false;

function ensureAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
}

function tone(freq, delay, dur, type = 'square', vol = 0.06, freqEnd) {
  if (!audioCtx || muted) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const semis = (base, s) => base * Math.pow(2, s / 12);

const sfx = {
  clear(n) {
    for (let i = 0; i < n; i++) tone(semis(392, i * 4), i * 0.05, 0.15);
  },
  tetris() {
    [0, 4, 7, 12].forEach((s, i) => tone(semis(523, s), i * 0.07, 0.22));
  },
  tspin(n) {
    tone(300, 0, 0.25, 'sawtooth', 0.05, 900);
    for (let i = 0; i < n; i++) tone(semis(660, i * 5), 0.15 + i * 0.07, 0.18, 'triangle', 0.08);
  },
  combo(c) {
    tone(semis(440, Math.min(c - 1, 12) * 2), 0.12, 0.12, 'triangle', 0.08);
  },
  b2b() {
    tone(1318, 0.25, 0.25, 'sine', 0.07);
    tone(1760, 0.32, 0.3, 'sine', 0.06);
  },
  perfect() {
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(semis(523, s), i * 0.08, 0.3, 'triangle', 0.08));
  },
  bomb() {
    tone(160, 0, 0.45, 'sawtooth', 0.09, 40);
    tone(90, 0.02, 0.5, 'square', 0.06, 30);
  },
  ray() {
    tone(2000, 0, 0.25, 'sawtooth', 0.05, 300);
  },
  tint() {
    [0, 3, 7, 10, 14].forEach((s, i) => tone(semis(587, s), i * 0.04, 0.15, 'sine', 0.07));
  },
  gravity() {
    tone(600, 0, 0.4, 'triangle', 0.08, 120);
  },
  freeze() {
    [24, 19, 12].forEach((s, i) => tone(semis(523, s), i * 0.09, 0.35, 'sine', 0.06));
  },
};

// ---- Render ----
function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  skin.drawBlock(context, x, y, colorIndex, size, alpha);
}

function drawGrid() {
  ctx.strokeStyle = skin.grid || gridColor;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  const now = performance.now();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  if (shake && now < shake.until) {
    const m = shake.mag * ((shake.until - now) / shake.ms);
    ctx.translate((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m);
  }
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);
  if (current.power) drawPowerGhost(current, gy);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
  if (current.power) drawPowerMark(ctx, current, current.x, current.y, BLOCK, now, true);

  drawEffects(now);
  ctx.restore();
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
  if (next.power) drawPowerMark(nextCtx, next, offX, offY, NB, 0, false);
}

// ---- Persistencia de records ----
function sanitizeRecord(r) {
  if (!r || typeof r !== 'object') return null;
  if (!Number.isFinite(r.score) || r.score < 0) return null;
  const num = v => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, NAME_MAX) : DEFAULT_NAME;
  return {
    name,
    score: Math.floor(r.score),
    lines: num(r.lines),
    maxCombo: num(r.maxCombo),
    level: Math.max(1, num(r.level)),
    date: typeof r.date === 'string' ? r.date : '',
  };
}

function loadRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(RECORDS_KEY));
    if (!Array.isArray(data)) return [];
    return data.map(sanitizeRecord).filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS);
  } catch (e) {
    return []; // JSON corrupto o sin almacenamiento
  }
}

function saveRecords(list) {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(list)); } catch (e) { /* sin almacenamiento */ }
}

function loadBests(list = loadRecords()) {
  const bests = { maxCombo: 0, maxLines: 0 };
  try {
    const data = JSON.parse(localStorage.getItem(BESTS_KEY));
    if (data && typeof data === 'object') {
      if (Number.isFinite(data.maxCombo) && data.maxCombo > 0) bests.maxCombo = Math.floor(data.maxCombo);
      if (Number.isFinite(data.maxLines) && data.maxLines > 0) bests.maxLines = Math.floor(data.maxLines);
    }
  } catch (e) { /* JSON corrupto o sin almacenamiento */ }
  // Los records guardados también cuentan para las mejores marcas
  for (const r of list) {
    bests.maxCombo = Math.max(bests.maxCombo, r.maxCombo);
    bests.maxLines = Math.max(bests.maxLines, r.lines);
  }
  return bests;
}

function updateBests() {
  const bests = loadBests();
  bests.maxCombo = Math.max(bests.maxCombo, maxCombo);
  bests.maxLines = Math.max(bests.maxLines, lines);
  try { localStorage.setItem(BESTS_KEY, JSON.stringify(bests)); } catch (e) { /* sin almacenamiento */ }
}

function loadLastName() {
  try {
    const n = localStorage.getItem(LAST_NAME_KEY);
    return typeof n === 'string' ? n.slice(0, NAME_MAX) : '';
  } catch (e) {
    return '';
  }
}

// Posición (0-based) que ocuparía una puntuación en el top, o -1 si no entra.
function recordRank(value, list) {
  if (value <= 0) return -1;
  const idx = list.findIndex(r => value > r.score);
  if (idx !== -1) return idx;
  return list.length < MAX_RECORDS ? list.length : -1;
}

// Guarda el récord pendiente con el nombre indicado (o el último usado / "Anónimo").
function commitPendingRecord(rawName) {
  if (!pendingRecord) return;
  let name = (rawName ?? '').trim().slice(0, NAME_MAX);
  if (!name) name = loadLastName().trim() || DEFAULT_NAME;
  const list = loadRecords();
  const rank = recordRank(pendingRecord.score, list);
  const record = { ...pendingRecord, name };
  pendingRecord = null;
  if (rank === -1) return;
  list.splice(rank, 0, record);
  saveRecords(list.slice(0, MAX_RECORDS));
  try { localStorage.setItem(LAST_NAME_KEY, name); } catch (e) { /* sin almacenamiento */ }
  highlightIndex = rank;
}

function renderRecords() {
  const list = loadRecords();
  recordsBody.replaceChildren();
  list.forEach((r, i) => {
    const tr = document.createElement('tr');
    if (i === highlightIndex) tr.classList.add('highlight');
    const d = r.date ? new Date(r.date) : null;
    tr.title = d && !isNaN(d) ? `Nivel ${r.level} · ${d.toLocaleDateString()}` : `Nivel ${r.level}`;
    for (const v of [i + 1, r.name, r.score.toLocaleString(), r.lines, `x${r.maxCombo}`]) {
      const td = document.createElement('td');
      td.textContent = v; // nunca innerHTML con datos del usuario
      tr.appendChild(td);
    }
    recordsBody.appendChild(tr);
  });
  recordsEmpty.classList.toggle('hidden', list.length > 0);
  const bests = loadBests(list);
  bestComboEl.textContent = `x${bests.maxCombo}`;
  bestLinesEl.textContent = bests.maxLines;
}

function showStartScreen() {
  overlayBox.classList.add('start');
  overlayTitle.textContent = 'TETRIS';
  overlayScore.textContent = 'Pulsa Jugar, Enter o Espacio para empezar';
  newRecordEl.classList.add('hidden');
  nameForm.classList.add('hidden');
  recordsSection.classList.remove('hidden');
  playBtn.classList.remove('hidden');
  restartBtn.classList.add('hidden');
  renderRecords();
  overlay.classList.remove('hidden');
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  updateBests();
  const rank = recordRank(score, loadRecords());
  if (rank !== -1) {
    pendingRecord = { name: '', score, lines, maxCombo, level, date: new Date().toISOString() };
    newRecordEl.textContent = `¡Nuevo récord! Puesto #${rank + 1}`;
    newRecordEl.classList.remove('hidden');
    nameForm.classList.remove('hidden');
    nameInput.value = loadLastName();
  } else {
    newRecordEl.classList.add('hidden');
    nameForm.classList.add('hidden');
  }
  overlayBox.classList.remove('start');
  overlayTitle.textContent = 'GAME OVER';
  overlayTitle.classList.remove('is-pause');
  pauseMenu.classList.add('hidden');
  controlsView.classList.add('hidden');
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()} · Líneas: ${lines} · Combo: x${maxCombo}`;
  recordsSection.classList.remove('hidden');
  playBtn.classList.add('hidden');
  restartBtn.classList.remove('hidden');
  renderRecords();
  overlay.classList.remove('hidden');
  if (pendingRecord) {
    nameInput.focus();
    nameInput.select();
  }
}

// ---- Menú de pausa ----

function intervalForLevel(lv) {
  return Math.max(100, 1000 - (lv - 1) * 90);
}

function clampStartLevel(n) {
  return Math.min(MAX_START_LEVEL, Math.max(MIN_START_LEVEL, n));
}

function setStartLevel(n) {
  startLevel = clampStartLevel(n);
  try { localStorage.setItem(START_LEVEL_KEY, String(startLevel)); } catch (e) { /* sin almacenamiento */ }
  renderMenu();
}

function renderMenu() {
  menuItems.forEach((item, i) => item.classList.toggle('selected', i === menuIndex));
  startLevelEl.textContent = startLevel;
  levelArrows[0].disabled = startLevel <= MIN_START_LEVEL;
  levelArrows[1].disabled = startLevel >= MAX_START_LEVEL;
}

function showMenuView(view) {
  menuView = view;
  pauseMenu.classList.toggle('hidden', view !== 'main');
  controlsView.classList.toggle('hidden', view !== 'controls');
  overlayTitle.textContent = view === 'controls' ? 'CONTROLES' : 'PAUSA';
  renderMenu();
}

function openMenu() {
  menuIndex = 0;
  overlayTitle.classList.add('is-pause');
  overlayScore.textContent = '';
  restartBtn.classList.add('hidden');
  showMenuView('main');
  overlay.classList.remove('hidden');
}

function closeMenu() {
  overlay.classList.add('hidden');
  pauseMenu.classList.add('hidden');
  controlsView.classList.add('hidden');
  menuView = 'main';
}

function menuAction(action) {
  switch (action) {
    case 'resume':   togglePause(); break;
    case 'restart':  init(); break;
    case 'controls': showMenuView('controls'); break;
    case 'back':     showMenuView('main'); break;
    // 'level' no hace nada con Enter: se cambia con ←/→ o con las flechas del botón
  }
}

function handleMenuKey(e) {
  const k = e.code;
  // Bloquear scroll y activación de botones con teclas de juego/navegación.
  if (k.startsWith('Arrow') || k === 'Space' || k === 'Enter' || k === 'NumpadEnter') e.preventDefault();
  if (menuView === 'controls') {
    if ((k === 'Enter' || k === 'NumpadEnter' || k === 'Backspace') && !e.repeat) showMenuView('main');
    return;
  }
  const item = menuItems[menuIndex];
  switch (k) {
    case 'ArrowUp':
      menuIndex = (menuIndex - 1 + menuItems.length) % menuItems.length;
      renderMenu();
      break;
    case 'ArrowDown':
      menuIndex = (menuIndex + 1) % menuItems.length;
      renderMenu();
      break;
    case 'ArrowLeft':
    case 'ArrowRight':
      if (item.dataset.action === 'level') setStartLevel(startLevel + (k === 'ArrowRight' ? 1 : -1));
      break;
    case 'Enter':
    case 'NumpadEnter':
      if (!e.repeat) menuAction(item.dataset.action);
      break;
  }
}

function togglePause() {
  if (gameOver || onStartScreen) return;
  paused = !paused;
  if (!paused) {
    closeMenu();
    // Ignorar teclas que se mantenían pulsadas durante el menú.
    resumeBlock = new Set(keysDown);
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayBox.classList.remove('start');
    recordsSection.classList.add('hidden');
    newRecordEl.classList.add('hidden');
    nameForm.classList.add('hidden');
    playBtn.classList.add('hidden');
    openMenu();
  }
}

function loop(ts) {
  if (gameOver || paused) return;
  const dt = ts - lastTime;
  lastTime = ts;
  if (freezeMs > 0) {
    freezeMs = Math.max(0, freezeMs - dt); // caída en pausa; soft/hard drop siguen activos
  } else {
    dropAccum += dt;
  }
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      lastRotate = false;
    } else {
      lockPiece();
    }
  }
  draw();
  if (gameOver) return;
  animId = requestAnimationFrame(loop);
}

// startScreen = true muestra la pantalla de inicio y no arranca el loop.
function init(startScreen = false) {
  // Si se reinicia sin pulsar Guardar, el récord no se pierde: se guarda con
  // lo escrito en el campo o, si está vacío, con el último nombre usado / "Anónimo".
  if (pendingRecord) commitPendingRecord(nameInput.value);
  pendingRecord = null;
  highlightIndex = -1;
  onStartScreen = startScreen;
  maxCombo = 0;
  board = createBoard();
  score = 0;
  lines = 0;
  level = startLevel;
  paused = false;
  gameOver = false;
  dropInterval = intervalForLevel(level);
  menuView = 'main';
  menuIndex = 0;
  resumeBlock = new Set();
  dropAccum = 0;
  combo = 0;
  b2b = false;
  lastRotate = false;
  banner = null;
  flashes = [];
  particles = [];
  shake = null;
  wildFx = [];
  powerPending = false;
  freezeMs = 0;
  current = null;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  closeMenu();
  restartBtn.classList.remove('hidden');
  cancelAnimationFrame(animId);
  if (startScreen) {
    draw();
    showStartScreen();
    return;
  }
  overlay.classList.add('hidden');
  nameInput.blur();
  animId = requestAnimationFrame(loop);
}

const GAME_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX'];

document.addEventListener('keydown', e => {
  // Mientras se escribe el nombre, el juego no reacciona al teclado
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
    // Una tecla mantenida desde la partida (p. ej. Espacio) no debe escribir en el nombre
    if (e.repeat) e.preventDefault();
    return;
  }
  if (e.target === skinSelect) return; // el selector de skin no debe mover piezas
  ensureAudio(); // el navegador exige un gesto del usuario para activar el audio
  keysDown.add(e.code);
  if (e.code === 'KeyM') { if (!e.repeat) muted = !muted; return; }
  if (onStartScreen) {
    if (e.repeat) return; // no arrancar ni hacer hard drop con la tecla mantenida
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
      e.preventDefault();
      init();
    }
    return;
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    if (e.repeat) return; // mantener P/Esc no debe alternar la pausa en bucle
    if (e.code === 'Escape' && paused && menuView === 'controls') showMenuView('main');
    else togglePause();
    return;
  }
  if (paused) { handleMenuKey(e); return; }
  if (gameOver) return;
  if (resumeBlock.has(e.code)) {
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
    return;
  }
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) { current.x--; lastRotate = false; }
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) { current.x++; lastRotate = false; }
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      if (!e.repeat) hardDrop(); // sin auto-repetición (p. ej. Espacio mantenido al pulsar Jugar)
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', () => {
  init();
  restartBtn.blur();
});

playBtn.addEventListener('click', () => {
  init();
  playBtn.blur();
});

nameForm.addEventListener('submit', e => {
  e.preventDefault();
  commitPendingRecord(nameInput.value);
  nameForm.classList.add('hidden');
  newRecordEl.classList.add('hidden');
  nameInput.blur();
  renderRecords();
});

resetRecordsBtn.addEventListener('click', () => {
  resetRecordsBtn.blur();
  if (!confirm('¿Borrar todos los records y mejores marcas?')) return;
  try {
    localStorage.removeItem(RECORDS_KEY);
    localStorage.removeItem(BESTS_KEY);
  } catch (e) { /* sin almacenamiento */ }
  // El récord pendiente de la partida actual tampoco se guarda
  pendingRecord = null;
  highlightIndex = -1;
  newRecordEl.classList.add('hidden');
  nameForm.classList.add('hidden');
  renderRecords();
});

// Al cerrar la pestaña con un récord sin nombre, se guarda igualmente
window.addEventListener('pagehide', () => {
  if (!pendingRecord) return;
  commitPendingRecord(nameInput.value);
  // Si la página vuelve desde la bfcache, el récord ya está guardado
  nameForm.classList.add('hidden');
  newRecordEl.classList.add('hidden');
  renderRecords();
});

document.addEventListener('keyup', e => {
  keysDown.delete(e.code);
  resumeBlock.delete(e.code);
});

window.addEventListener('blur', () => {
  keysDown.clear();
  resumeBlock.clear();
});

menuItems.forEach((item, i) => {
  item.addEventListener('mouseenter', () => { menuIndex = i; renderMenu(); });
  if (item.dataset.action === 'level') return; // se controla con sus flechas
  item.addEventListener('click', () => {
    item.blur(); // no robar Enter/Espacio al teclado
    menuAction(item.dataset.action);
  });
});

controlsView.querySelector('[data-action="back"]').addEventListener('click', e => {
  e.currentTarget.blur();
  showMenuView('main');
});

levelArrows.forEach(btn => {
  btn.addEventListener('click', () => {
    btn.blur();
    setStartLevel(startLevel + Number(btn.dataset.delta));
  });
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* sin almacenamiento */ }
  themeBtn.textContent = theme === 'dark' ? '☀ Modo claro' : '🌙 Modo oscuro';
  gridColor = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim() || gridColor;
  if (current) draw(); // repintar si el juego está en pausa o terminado
}

themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  themeBtn.blur(); // no robar el foco al teclado (Espacio)
});

function applySkin(id) {
  if (!Object.prototype.hasOwnProperty.call(SKINS, id)) id = 'retro';
  skin = SKINS[id];
  COLORS = skin.colors;
  const bg = skin.bg || '';
  canvas.style.background = bg;
  nextCanvas.style.background = bg;
  skinSelect.value = id;
  try { localStorage.setItem(SKIN_KEY, id); } catch (e) { /* sin almacenamiento */ }
  if (current) { draw(); drawNext(); } // repintar aunque el juego esté en pausa o terminado
}

for (const [id, s] of Object.entries(SKINS)) {
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = s.name;
  skinSelect.appendChild(opt);
}

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  skinSelect.blur(); // devolver el teclado al juego
});

let savedSkin = null;
try { savedSkin = localStorage.getItem(SKIN_KEY); } catch (e) { /* ignorar */ }
applySkin(savedSkin);

let savedTheme = null;
try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* ignorar */ }

try {
  const saved = parseInt(localStorage.getItem(START_LEVEL_KEY), 10);
  if (!Number.isNaN(saved)) startLevel = clampStartLevel(saved);
} catch (e) { /* ignorar */ }

init(true); // pantalla de inicio con la tabla de records
applyTheme(savedTheme === 'light' ? 'light' : 'dark');
