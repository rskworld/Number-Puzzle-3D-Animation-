/*
  Number Puzzle (3D + Animation)
  For support, licensing, or custom development inquiries: help@rskworld.in
  Phone/WhatsApp: +91 9330539277
  Website: https://rskworld.in
  Business Inquiries: help@rskworld.in
  Contributing: Suggestions and improvements are welcome!
*/

(() => {
  'use strict';

  /** DOM elements */
  const board = document.getElementById('board');
  const gridSizeSelect = document.getElementById('gridSize');
  const movesEl = document.getElementById('moves');
  const timeEl = document.getElementById('time');
  const bestEl = document.getElementById('best');
  const statusEl = document.getElementById('status');
  const btnQuick = document.getElementById('btnQuick');
  const btnShuffle = document.getElementById('btnShuffle');
  const btnReset = document.getElementById('btnReset');
  const btnHint = document.getElementById('btnHint');
  const btnUndo = document.getElementById('btnUndo');
  const btnSolve = document.getElementById('btnSolve');
  const btnPause = document.getElementById('btnPause');
  const btnResume = document.getElementById('btnResume');
  const toggleSound = document.getElementById('toggleSound');
  const toggleTheme = document.getElementById('toggleTheme');
  const celebrationEl = document.getElementById('celebration');
  const overlay = document.getElementById('overlay');

  /** Game state */
  let size = parseInt(board.getAttribute('data-size'), 10) || 4; // default 4x4
  let arrangement = []; // flattened array of tile numbers; 0 = blank
  let moves = 0;
  let secondsElapsed = 0;
  let timerId = 0;
  let paused = false;
  let undoStack = []; // stack of {value, fromIndex, toIndex}
  let soundOn = true;
  let themeLight = false;
  let inputsLocked = false; // blocks manual input
  let solving = false; // solver running
  const tileElsByValue = new Map();

  /** Layout config */
  const GAP = 10; // px (match --gap in CSS)

  function updateCssVars() {
    const boardRect = board.getBoundingClientRect();
    const boardWidth = Math.min(boardRect.width, boardRect.height);
    const tileSize = (boardWidth - GAP * (size - 1)) / size;
    board.style.setProperty('--tile-size', `${tileSize}px`);
  }

  function isSolved(arr) {
    const lastIndex = size * size - 1;
    for (let i = 0; i < lastIndex; i++) {
      if (arr[i] !== i + 1) return false;
    }
    return arr[lastIndex] === 0;
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
  }

  function countInversions(array) {
    const a = array.filter(v => v !== 0);
    let inv = 0;
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length; j++) {
        if (a[i] > a[j]) inv++;
      }
    }
    return inv;
  }

  function blankRowFromBottom(arr) {
    const index = arr.indexOf(0);
    const rowFromTop = Math.floor(index / size);
    const rowFromBottom = size - rowFromTop; // 1-based
    return rowFromBottom;
  }

  function isSolvable(arr) {
    const inversions = countInversions(arr);
    if (size % 2 === 1) {
      return inversions % 2 === 0;
    }
    const blankRow = blankRowFromBottom(arr);
    // For even width: inversions + blankRowFromBottom must be odd
    return (inversions + blankRow) % 2 === 1;
  }

  function generateSolved(size) {
    const arr = [];
    for (let i = 1; i <= size * size - 1; i++) arr.push(i);
    arr.push(0);
    return arr;
  }

  function shuffledSolvable() {
    const base = generateSolved(size);
    let arr = base.slice();
    do {
      // Fisher–Yates
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    } while (!isSolvable(arr) || isSolved(arr));
    return arr;
  }

  function idxToRC(index) {
    return { r: Math.floor(index / size), c: index % size };
  }

  function rcToIdx(r, c) {
    return r * size + c;
  }

  function neighborIndexes(index) {
    const { r, c } = idxToRC(index);
    const n = [];
    if (r > 0) n.push(rcToIdx(r - 1, c));
    if (r < size - 1) n.push(rcToIdx(r + 1, c));
    if (c > 0) n.push(rcToIdx(r, c - 1));
    if (c < size - 1) n.push(rcToIdx(r, c + 1));
    return n;
  }

  function positionTile(value, index) {
    const el = tileElsByValue.get(value);
    if (!el) return;
    const { r, c } = idxToRC(index);
    const x = c * (GAP + parseFloat(getComputedStyle(board).getPropertyValue('--tile-size') || '0'));
    const y = r * (GAP + parseFloat(getComputedStyle(board).getPropertyValue('--tile-size') || '0'));
    el.style.setProperty('--x', `${x}px`);
    el.style.setProperty('--y', `${y}px`);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.setAttribute('data-index', String(index));
  }

  function renderAll() {
    updateCssVars();
    for (let i = 0; i < arrangement.length; i++) {
      const v = arrangement[i];
      if (v !== 0) positionTile(v, i);
    }
  }

  function clearBoard() {
    tileElsByValue.clear();
    board.innerHTML = '';
  }

  function createTile(value) {
    const el = document.createElement('button');
    el.className = 'tile';
    el.type = 'button';
    el.setAttribute('aria-label', `Tile ${value}`);
    el.textContent = String(value);
    el.addEventListener('click', () => tryMoveTile(value));
    return el;
  }

  function initBoard() {
    clearBoard();
    arrangement = shuffledSolvable();
    moves = 0;
    movesEl.textContent = String(moves);
    secondsElapsed = 0;
    updateTimeUI();
    statusEl.textContent = 'Shuffled and ready';
    board.setAttribute('data-size', String(size));
    board.classList.remove('win');
    overlay.hidden = true;
    paused = false;
    undoStack = [];

    // attach tiles
    for (let i = 0; i < arrangement.length; i++) {
      const v = arrangement[i];
      if (v === 0) continue; // blank
      const tile = createTile(v);
      board.appendChild(tile);
      tileElsByValue.set(v, tile);
    }
    renderAll();
    startTimer();
    saveProgress();
  }

  function blankIndex() {
    return arrangement.indexOf(0);
  }

  function tryMoveTile(value) {
    if (paused) return false;
    if (inputsLocked && !solving) return false;
    const currentIndex = arrangement.indexOf(value);
    const bIndex = blankIndex();
    const canMove = neighborIndexes(currentIndex).includes(bIndex);
    if (!canMove) return false;
    // swap in arrangement
    [arrangement[currentIndex], arrangement[bIndex]] = [arrangement[bIndex], arrangement[currentIndex]];
    undoStack.push({ value, fromIndex: currentIndex, toIndex: bIndex });
    moves++;
    movesEl.textContent = String(moves);
    statusEl.textContent = 'Playing…';
    positionTile(value, bIndex);
    checkWin();
    saveProgress();
    return true;
  }

  function checkWin() {
    if (isSolved(arrangement)) {
      statusEl.textContent = 'Completed! Great job 🎉';
      board.classList.add('win');
      spawnConfetti();
      setTimeout(() => board.classList.remove('win'), 1200);
      stopTimer();
      updateBestStats();
      localStorage.removeItem(progressKey());
      return true;
    }
    return false;
  }

  function performShuffle() {
    arrangement = shuffledSolvable();
    moves = 0;
    movesEl.textContent = String(moves);
    secondsElapsed = 0;
    updateTimeUI();
    statusEl.textContent = 'Shuffled and ready';
    board.classList.remove('win');
    undoStack = [];
    renderAll();
    startTimer(true);
    saveProgress();
  }

  function resetSolved() {
    arrangement = generateSolved(size);
    moves = 0;
    movesEl.textContent = String(moves);
    secondsElapsed = 0;
    updateTimeUI();
    statusEl.textContent = 'Reset to solved state';
    board.classList.remove('win');
    renderAll();
    stopTimer();
    undoStack = [];
    saveProgress();
  }

  function manhattanDistance(value, index) {
    if (value === 0) return 0;
    const goalIndex = value - 1;
    const { r: gr, c: gc } = idxToRC(goalIndex);
    const { r, c } = idxToRC(index);
    return Math.abs(gr - r) + Math.abs(gc - c);
  }

  function totalManhattan(arr) {
    let sum = 0;
    for (let i = 0; i < arr.length; i++) sum += manhattanDistance(arr[i], i);
    return sum;
  }

  function findHintMove() {
    const b = blankIndex();
    const neighbors = neighborIndexes(b);
    // Evaluate each neighbor tile if moved into blank
    let best = null;
    let bestScore = Infinity;
    for (const nIdx of neighbors) {
      const v = arrangement[nIdx];
      if (v === 0) continue;
      // Simulate moving v into blank
      const temp = arrangement.slice();
      [temp[nIdx], temp[b]] = [temp[b], temp[nIdx]];
      const score = totalManhattan(temp);
      if (score < bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  function showHint() {
    // Remove existing hint marks first
    tileElsByValue.forEach(el => el.classList.remove('hint'));
    const v = findHintMove();
    if (v != null) {
      const el = tileElsByValue.get(v);
      if (el) {
        el.classList.add('hint');
        setTimeout(() => el.classList.remove('hint'), 1400);
      }
    }
  }

  function undoMove() {
    if (paused || undoStack.length === 0) return;
    const last = undoStack.pop();
    const currentIdx = arrangement.indexOf(0);
    // Move tile back
    const tileValue = last.value;
    const tileIdx = arrangement.indexOf(tileValue);
    if (tileIdx !== last.toIndex) return; // mismatch guard
    [arrangement[last.fromIndex], arrangement[last.toIndex]] = [arrangement[last.toIndex], arrangement[last.fromIndex]];
    moves = Math.max(0, moves - 1);
    movesEl.textContent = String(moves);
    positionTile(tileValue, last.fromIndex);
    statusEl.textContent = 'Undid last move';
    saveProgress();
  }

  function startTimer(restart = false) {
    if (restart) secondsElapsed = 0;
    if (timerId) clearInterval(timerId);
    timerId = window.setInterval(() => {
      if (!paused) {
        secondsElapsed++;
        updateTimeUI();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = 0; }
  }

  function updateTimeUI() {
    if (timeEl) timeEl.textContent = formatTime(secondsElapsed);
  }

  function pauseGame() {
    paused = true;
    overlay.hidden = false;
    statusEl.textContent = 'Paused';
  }

  function resumeGame() {
    paused = false;
    overlay.hidden = true;
    statusEl.textContent = 'Playing…';
  }

  function setControlsDisabled(disabled) {
    [btnQuick, btnShuffle, btnReset, btnHint, btnUndo, btnPause, btnSolve, gridSizeSelect].forEach(el => {
      if (el) el.disabled = !!disabled;
    });
    if (toggleSound) toggleSound.disabled = !!disabled;
    if (toggleTheme) toggleTheme.disabled = !!disabled;
    board.style.cursor = disabled ? 'progress' : 'default';
  }

  function bestKey() { return `np.best.${size}`; }
  function progressKey() { return `np.progress.${size}`; }

  function updateBestStats() {
    const bestRaw = localStorage.getItem(bestKey());
    const current = { moves, secondsElapsed };
    let better = false;
    if (!bestRaw) better = true;
    else {
      const best = JSON.parse(bestRaw);
      // Prefer fewer moves, then time
      if (current.moves < best.moves) better = true;
      else if (current.moves === best.moves && current.secondsElapsed < best.secondsElapsed) better = true;
    }
    if (better) localStorage.setItem(bestKey(), JSON.stringify(current));
    renderBest();
  }

  function renderBest() {
    const bestRaw = localStorage.getItem(bestKey());
    if (!bestRaw) { bestEl.textContent = '—'; return; }
    const best = JSON.parse(bestRaw);
    bestEl.textContent = `${best.moves} / ${formatTime(best.secondsElapsed)}`;
  }

  function saveProgress() {
    const data = { arrangement, moves, secondsElapsed, undoStack };
    localStorage.setItem(progressKey(), JSON.stringify(data));
  }

  function loadProgress() {
    const raw = localStorage.getItem(progressKey());
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      if (!Array.isArray(data.arrangement) || data.arrangement.length !== size * size) return false;
      arrangement = data.arrangement;
      moves = data.moves || 0;
      secondsElapsed = data.secondsElapsed || 0;
      undoStack = data.undoStack || [];
      movesEl.textContent = String(moves);
      updateTimeUI();
      statusEl.textContent = 'Restored from autosave';
      board.setAttribute('data-size', String(size));
      board.classList.remove('win');
      overlay.hidden = true;
      paused = false;
      clearBoard();
      // attach tiles
      for (let i = 0; i < arrangement.length; i++) {
        const v = arrangement[i];
        if (v === 0) continue;
        const tile = createTile(v);
        board.appendChild(tile);
        tileElsByValue.set(v, tile);
      }
      renderAll();
      startTimer();
      renderBest();
      return true;
    } catch {}
    return false;
  }

  function applyTheme() {
    const root = document.documentElement;
    if (themeLight) root.classList.add('theme-light');
    else root.classList.remove('theme-light');
  }

  function loadSettings() {
    soundOn = localStorage.getItem('np.sound') !== '0';
    themeLight = localStorage.getItem('np.theme') === 'light';
    toggleSound.checked = soundOn;
    toggleTheme.checked = themeLight;
    applyTheme();
    renderBest();
  }

  function persistSettings() {
    localStorage.setItem('np.sound', soundOn ? '1' : '0');
    localStorage.setItem('np.theme', themeLight ? 'light' : 'dark');
  }

  // Keyboard controls: arrow keys
  function handleKey(e) {
    const key = e.key;
    if (inputsLocked) return;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
    e.preventDefault();
    const b = blankIndex();
    const { r, c } = idxToRC(b);
    let targetIdx = null;
    if (key === 'ArrowUp' && r < size - 1) targetIdx = rcToIdx(r + 1, c); // move tile below up
    if (key === 'ArrowDown' && r > 0) targetIdx = rcToIdx(r - 1, c); // tile above down
    if (key === 'ArrowLeft' && c < size - 1) targetIdx = rcToIdx(r, c + 1); // tile right left
    if (key === 'ArrowRight' && c > 0) targetIdx = rcToIdx(r, c - 1); // tile left right
    if (targetIdx != null) {
      const v = arrangement[targetIdx];
      tryMoveTile(v);
    }
  }

  // ---------- A* Solver (fallback) ----------
  function encode(arr) { return arr.join(','); }

  function aStarSolve(startArr) {
    const goalArr = generateSolved(size);
    const startKey = encode(startArr);
    const goalKey = encode(goalArr);
    if (startKey === goalKey) return [];

    const startH = totalManhattan(startArr);
    const open = [];
    function heapPush(n) {
      open.push(n);
      let i = open.length - 1;
      while (i > 0) {
        const p = Math.floor((i - 1) / 2);
        if (open[p].f <= open[i].f) break;
        const t = open[p]; open[p] = open[i]; open[i] = t; i = p;
      }
    }
    function heapPop() {
      const top = open[0];
      const last = open.pop();
      if (open.length) {
        open[0] = last;
        let i = 0;
        while (true) {
          let l = 2 * i + 1, r = l + 1, smallest = i;
          if (l < open.length && open[l].f < open[smallest].f) smallest = l;
          if (r < open.length && open[r].f < open[smallest].f) smallest = r;
          if (smallest === i) break;
          const t = open[i]; open[i] = open[smallest]; open[smallest] = t; i = smallest;
        }
      }
      return top;
    }

    const bestG = new Map();
    const parent = new Map(); // key -> { prev, move }

    heapPush({ key: startKey, arr: startArr.slice(), g: 0, h: startH, f: startH, blankIdx: startArr.indexOf(0) });
    bestG.set(startKey, 0);

    const MAX_EXPANSIONS = size <= 3 ? 200000 : 180000; // guard
    let expansions = 0;

    while (open.length) {
      if (++expansions > MAX_EXPANSIONS) break;
      const node = heapPop();
      if (node.key === goalKey) {
        // reconstruct
        const path = [];
        let k = node.key;
        while (k !== startKey) {
          const info = parent.get(k);
          if (!info) break;
          path.push(info.move);
          k = info.prev;
        }
        return path.reverse();
      }

      const b = node.blankIdx;
      const neighbors = neighborIndexes(b);
      for (const nIdx of neighbors) {
        const v = node.arr[nIdx];
        if (v === 0) continue;
        const nextArr = node.arr.slice();
        // swap tile v into blank position
        [nextArr[b], nextArr[nIdx]] = [nextArr[nIdx], nextArr[b]];
        const nextKey = encode(nextArr);
        const g2 = node.g + 1;
        if (bestG.has(nextKey) && bestG.get(nextKey) <= g2) continue;
        const h2 = totalManhattan(nextArr);
        const f2 = g2 + h2;
        bestG.set(nextKey, g2);
        parent.set(nextKey, { prev: node.key, move: v });
        heapPush({ key: nextKey, arr: nextArr, g: g2, h: h2, f: f2, blankIdx: nIdx });
      }
    }
    return null; // failed/aborted
  }

  // ---------- IDA* Solver with Manhattan + Linear Conflict ----------
  function linearConflict(arr) {
    let conflicts = 0;
    // rows
    for (let r = 0; r < size; r++) {
      for (let c1 = 0; c1 < size; c1++) {
        const t1 = arr[rcToIdx(r, c1)];
        if (t1 === 0) continue;
        const gr1 = Math.floor((t1 - 1) / size);
        if (gr1 !== r) continue;
        const gc1 = (t1 - 1) % size;
        for (let c2 = c1 + 1; c2 < size; c2++) {
          const t2 = arr[rcToIdx(r, c2)];
          if (t2 === 0) continue;
          const gr2 = Math.floor((t2 - 1) / size);
          if (gr2 !== r) continue;
          const gc2 = (t2 - 1) % size;
          if (gc1 > gc2) conflicts++;
        }
      }
    }
    // cols
    for (let c = 0; c < size; c++) {
      for (let r1 = 0; r1 < size; r1++) {
        const t1 = arr[rcToIdx(r1, c)];
        if (t1 === 0) continue;
        const gc1 = (t1 - 1) % size;
        if (gc1 !== c) continue;
        const gr1 = Math.floor((t1 - 1) / size);
        for (let r2 = r1 + 1; r2 < size; r2++) {
          const t2 = arr[rcToIdx(r2, c)];
          if (t2 === 0) continue;
          const gc2 = (t2 - 1) % size;
          if (gc2 !== c) continue;
          const gr2 = Math.floor((t2 - 1) / size);
          if (gr1 > gr2) conflicts++;
        }
      }
    }
    return conflicts;
  }

  function heuristic(arr) {
    return totalManhattan(arr) + 2 * linearConflict(arr);
  }

  function idaStarSolve(startArr) {
    const arr = startArr.slice();
    let blank = arr.indexOf(0);
    const pathMoves = [];
    let threshold = heuristic(arr);
    const DIRS = [ -size, +size, -1, +1 ]; // up, down, left, right
    const OPP = [ 1, 0, 3, 2 ];

    function search(g, prevDir) {
      const h = heuristic(arr);
      if (h === 0) return true;
      const f = g + h;
      if (f > threshold) return f;
      let min = Infinity;
      const br = Math.floor(blank / size), bc = blank % size;
      for (let dir = 0; dir < 4; dir++) {
        if (prevDir !== -1 && dir === OPP[prevDir]) continue;
        if (dir === 0 && br === 0) continue;
        if (dir === 1 && br === size - 1) continue;
        if (dir === 2 && bc === 0) continue;
        if (dir === 3 && bc === size - 1) continue;
        const nBlank = blank + DIRS[dir];
        const movedValue = arr[nBlank];
        // move tile into blank
        arr[blank] = movedValue; arr[nBlank] = 0;
        const oldBlank = blank; blank = nBlank;
        pathMoves.push(movedValue);
        const t = search(g + 1, dir);
        if (t === true) return true;
        if (t < min) min = t;
        // undo
        pathMoves.pop();
        arr[nBlank] = movedValue; arr[oldBlank] = 0; blank = oldBlank;
      }
      return min;
    }

    // Iteratively deepen
    const MAX_THRESHOLD = Number.POSITIVE_INFINITY; // no cap: will keep deepening until solved
    while (threshold <= MAX_THRESHOLD) {
      const t = search(0, -1);
      if (t === true) return pathMoves.slice();
      if (!isFinite(t)) return null;
      threshold = t;
      // Best-effort progress text; may not repaint until yielding
      statusEl.textContent = `Solving… depth ${threshold}`;
    }
    return null;
  }

  function animateSolution(movesList) {
    if (!Array.isArray(movesList) || movesList.length === 0) { setControlsDisabled(false); inputsLocked = false; solving = false; return; }
    let i = 0;
    function step() {
      if (i >= movesList.length) {
        solving = false;
        inputsLocked = false;
        setControlsDisabled(false);
        checkWin();
        return;
      }
      const v = movesList[i++];
      tryMoveTile(v);
      setTimeout(step, 160);
    }
    step();
  }

  function solveCurrent() {
    if (isSolved(arrangement)) { statusEl.textContent = 'Already solved'; return; }
    inputsLocked = true;
    solving = true;
    setControlsDisabled(true);
    statusEl.textContent = 'Solving…';
    setTimeout(() => {
      // Prefer IDA* universally; fallback to A* if needed
      const path = idaStarSolve(arrangement) || aStarSolve(arrangement);
      if (!path) {
        statusEl.textContent = 'Continuing… This may take a while.';
        setTimeout(() => {
          const p2 = idaStarSolve(arrangement);
          if (!p2) {
            statusEl.textContent = 'Solver could not find a solution in time.';
            inputsLocked = false; solving = false; setControlsDisabled(false);
          } else {
            statusEl.textContent = `Auto-solve (${p2.length} moves)`;
            animateSolution(p2);
          }
        }, 30);
        return;
      }
      statusEl.textContent = `Auto-solve (${path.length} moves)`;
      animateSolution(path);
    }, 20);
  }

  // 3D tilt effect
  function attachTilt() {
    let raf = 0;
    let targetX = -5, targetY = 5; // initial
    function applyTilt() {
      board.style.setProperty('--rx', `${targetX}deg`);
      board.style.setProperty('--ry', `${targetY}deg`);
      raf = 0;
    }
    function onMove(e) {
      const rect = board.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const x = (('touches' in e) ? e.touches[0].clientX : e.clientX) - cx;
      const y = (('touches' in e) ? e.touches[0].clientY : e.clientY) - cy;
      const nx = Math.max(-1, Math.min(1, x / (rect.width / 2)));
      const ny = Math.max(-1, Math.min(1, y / (rect.height / 2)));
      targetY = -nx * 10; // rotateY
      targetX = ny * 10;  // rotateX
      if (!raf) raf = requestAnimationFrame(applyTilt);
    }
    function onLeave() {
      targetX = 5; targetY = -5;
      if (!raf) raf = requestAnimationFrame(applyTilt);
    }
    board.addEventListener('mousemove', onMove);
    board.addEventListener('mouseleave', onLeave);
    board.addEventListener('touchstart', onMove, { passive: true });
    board.addEventListener('touchmove', onMove, { passive: true });
    board.addEventListener('touchend', onLeave, { passive: true });
  }

  function spawnConfetti() {
    // Clear previous
    celebrationEl.innerHTML = '';
    const colors = ['#66cfff', '#ffd36a', '#9cff6a', '#ff6a6a', '#a18cff'];
    const pieces = 80;
    const { width, height } = celebrationEl.getBoundingClientRect();
    for (let i = 0; i < pieces; i++) {
      const d = document.createElement('div');
      d.className = 'confetti';
      const x = Math.random() * width;
      const y = -20 - Math.random() * 60;
      const rot = Math.random() * 360;
      const delay = Math.random() * 0.3;
      const fall = 0.8 + Math.random() * 0.9;
      const color = colors[i % colors.length];
      d.style.background = color;
      d.style.left = `${x}px`;
      d.style.top = `${y}px`;
      d.style.opacity = '1';
      d.animate([
        { transform: `translate(-50%, -50%) rotate(${rot}deg)`, opacity: 1 },
        { transform: `translate(-50%, ${height + 60}px) rotate(${rot + 540}deg)`, opacity: .9 }
      ], { duration: 1500 * fall, delay: delay * 1000, easing: 'cubic-bezier(.2,.7,.2,1)' });
      celebrationEl.appendChild(d);
    }
    setTimeout(() => { celebrationEl.innerHTML = ''; }, 2600);
  }

  // Event bindings
  window.addEventListener('resize', () => {
    updateCssVars();
    renderAll();
  });
  document.addEventListener('keydown', handleKey);
  btnQuick.addEventListener('click', () => { performShuffle(); });
  btnShuffle.addEventListener('click', performShuffle);
  btnReset.addEventListener('click', resetSolved);
  btnHint.addEventListener('click', showHint);
  btnUndo.addEventListener('click', undoMove);
  btnPause.addEventListener('click', () => { paused ? resumeGame() : pauseGame(); });
  btnResume.addEventListener('click', resumeGame);
  btnSolve.addEventListener('click', solveCurrent);
  toggleSound.addEventListener('change', () => { soundOn = toggleSound.checked; persistSettings(); });
  toggleTheme.addEventListener('change', () => { themeLight = toggleTheme.checked; applyTheme(); persistSettings(); });
  gridSizeSelect.addEventListener('change', () => {
    size = parseInt(gridSizeSelect.value, 10);
    if (!loadProgress()) initBoard();
  });

  // Initialize
  attachTilt();
  loadSettings();
  if (!loadProgress()) initBoard();
})();


