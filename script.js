// ─── Configuration ───────────────────────────────────────────────────────────
const COLS        = 20;          // grid columns
const ROWS        = 20;          // grid rows
const CELL        = 20;          // px per cell
const BASE_SPEED  = 150;         // ms per tick at score 0 (≈ Nokia 3310 feel)
const SPEED_STEP  = 5;           // score interval that triggers a speed-up
const SPEED_INC   = 8;           // ms shaved off per speed-up
const MIN_SPEED   = 60;          // fastest allowed tick (ms)

// Nokia LCD colours
const COLOR_BG    = '#8bac0f';
const COLOR_DARK  = '#0f380f';
const COLOR_MID   = '#306230';

// ─── DOM refs ────────────────────────────────────────────────────────────────
const canvas       = document.getElementById('canvas');
const ctx          = canvas.getContext('2d');
const scoreEl      = document.getElementById('score');
const overlay      = document.getElementById('overlay');
const overlayScore = document.getElementById('overlay-score');
const pauseBanner  = document.getElementById('pause-banner');
const btnPlay      = document.getElementById('btn-play');

// Fix canvas dimensions once
canvas.width  = COLS * CELL;
canvas.height = ROWS * CELL;

// ─── Game state ──────────────────────────────────────────────────────────────
let snake, dir, nextDir, food, score, paused, gameOver, timerId;

// ─── Initialise / reset ──────────────────────────────────────────────────────
function init() {
  // Snake starts horizontally centred, 3 cells long, moving right
  const startRow = Math.floor(ROWS / 2);
  snake   = [
    { x: 12, y: startRow },
    { x: 11, y: startRow },
    { x: 10, y: startRow },
  ];
  dir      = { x: 1, y: 0 };
  nextDir  = { x: 1, y: 0 };
  score    = 0;
  paused   = false;
  gameOver = false;

  scoreEl.textContent = 0;
  overlay.classList.add('hidden');
  pauseBanner.classList.add('hidden');

  placeFood();
  clearTimeout(timerId);
  tick();
}

// ─── Game loop ───────────────────────────────────────────────────────────────
function tick() {
  if (paused || gameOver) return;

  dir = nextDir;

  // New head position
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  // Wall collision
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    endGame(); return;
  }

  // Self collision
  if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
    endGame(); return;
  }

  snake.unshift(head);          // grow head

  // Food eaten?
  if (head.x === food.x && head.y === food.y) {
    score++;
    scoreEl.textContent = score;
    placeFood();                // tail stays → snake is 1 longer
  } else {
    snake.pop();                // remove tail to keep same length
  }

  draw();
  timerId = setTimeout(tick, currentSpeed());
}

// Speed increases every SPEED_STEP points
function currentSpeed() {
  const reductions = Math.floor(score / SPEED_STEP);
  return Math.max(MIN_SPEED, BASE_SPEED - reductions * SPEED_INC);
}

// ─── Drawing ─────────────────────────────────────────────────────────────────
function draw() {
  // Background
  ctx.fillStyle = COLOR_BG;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid (optional LCD texture)
  ctx.strokeStyle = 'rgba(0,0,0,0.06)';
  ctx.lineWidth = 0.5;
  for (let r = 0; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * CELL);
    ctx.lineTo(canvas.width, r * CELL);
    ctx.stroke();
  }
  for (let c = 0; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * CELL, 0);
    ctx.lineTo(c * CELL, canvas.height);
    ctx.stroke();
  }

  // Food — small centred square
  ctx.fillStyle = COLOR_DARK;
  const fp = 5;   // inset
  ctx.fillRect(food.x * CELL + fp, food.y * CELL + fp, CELL - fp * 2, CELL - fp * 2);

  // Snake body
  snake.forEach((seg, i) => {
    ctx.fillStyle = i === 0 ? COLOR_DARK : COLOR_MID;   // head slightly darker
    const p = 1;  // 1px gap between cells for pixel feel
    ctx.fillRect(seg.x * CELL + p, seg.y * CELL + p, CELL - p * 2, CELL - p * 2);
  });
}

// ─── Food placement ──────────────────────────────────────────────────────────
function placeFood() {
  let pos;
  // Keep picking until we land on an empty cell
  do {
    pos = { x: randInt(0, COLS - 1), y: randInt(0, ROWS - 1) };
  } while (snake.some(seg => seg.x === pos.x && seg.y === pos.y));
  food = pos;
}

// ─── Game over ───────────────────────────────────────────────────────────────
function endGame() {
  gameOver = true;
  clearTimeout(timerId);
  draw();   // render final frame

  overlayScore.textContent = `SCORE: ${score}`;
  overlay.classList.remove('hidden');
}

// ─── Pause / resume ──────────────────────────────────────────────────────────
function togglePause() {
  if (gameOver) return;
  paused = !paused;
  pauseBanner.classList.toggle('hidden', !paused);
  if (!paused) tick();  // restart loop
}

// ─── Input handling ──────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  switch (e.key) {
    case 'ArrowUp':
      // Prevent reversing: can't go up if currently moving down
      if (dir.y !== 1) nextDir = { x: 0, y: -1 };
      e.preventDefault(); break;
    case 'ArrowDown':
      if (dir.y !== -1) nextDir = { x: 0, y: 1 };
      e.preventDefault(); break;
    case 'ArrowLeft':
      if (dir.x !== 1) nextDir = { x: -1, y: 0 };
      e.preventDefault(); break;
    case 'ArrowRight':
      if (dir.x !== -1) nextDir = { x: 1, y: 0 };
      e.preventDefault(); break;
    case ' ':
      togglePause();
      e.preventDefault(); break;
    case 'Enter':
      if (gameOver) init();
      break;
  }
});

btnPlay.addEventListener('click', init);

// ─── Utility ─────────────────────────────────────────────────────────────────
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ─── Kick off ────────────────────────────────────────────────────────────────
init();
