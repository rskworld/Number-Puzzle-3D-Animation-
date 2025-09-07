<?php
/**
 * Number Puzzle (3D + Animation)
 * For support, licensing, or custom development inquiries: help@rskworld.in
 * Phone/WhatsApp: +91 9330539277
 * Website: https://rskworld.in
 * Business Inquiries: help@rskworld.in
 * Contributing: Suggestions and improvements are welcome!
 */
?><!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Rearrange the numbered tiles to order them sequentially in the grid. 3D tiles with smooth animations.">
    <meta name="author" content="RSK World">
    <title>Number Puzzle • RSK World</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="./style.css">
  </head>
  <body>
    <header class="site-header">
      <div class="container">
        <h1 class="title">Number Puzzle</h1>
        <p class="tagline">Rearrange the numbered tiles to order them sequentially in the grid.</p>
      </div>
    </header>

    <main class="container main">
      <section class="controls" aria-label="Game Controls">
        <div class="control-row">
          <label for="gridSize" class="control-label">Grid Size</label>
          <select id="gridSize" class="control-select" aria-label="Grid Size">
            <option value="3">3 × 3</option>
            <option value="4" selected>4 × 4</option>
            <option value="5">5 × 5</option>
            <option value="6">6 × 6</option>
          </select>

          <button id="btnQuick" class="btn primary" aria-label="Quick play (new game)">Quick Play</button>
          <button id="btnShuffle" class="btn" aria-label="Shuffle tiles">Shuffle</button>
          <button id="btnReset" class="btn" aria-label="Reset puzzle">Reset</button>
          <button id="btnHint" class="btn ghost" aria-label="Show a hint">Hint</button>
          <button id="btnSolve" class="btn ghost" aria-label="Auto-solve puzzle">Solve</button>
          <button id="btnUndo" class="btn ghost" aria-label="Undo last move">Undo</button>
          <button id="btnPause" class="btn ghost" aria-label="Pause or resume">Pause</button>

          <label class="switch"><input type="checkbox" id="toggleSound" checked><span>Sound</span></label>
          <label class="switch"><input type="checkbox" id="toggleTheme"><span>Light</span></label>
        </div>

        <div class="stats" aria-live="polite">
          <div class="stat"><span class="stat-label">Moves</span><span id="moves" class="stat-value">0</span></div>
          <div class="stat"><span class="stat-label">Time</span><span id="time" class="stat-value">00:00</span></div>
          <div class="stat"><span class="stat-label">Best</span><span id="best" class="stat-value">—</span></div>
          <div class="stat"><span class="stat-label">Status</span><span id="status" class="stat-value">Shuffled and ready</span></div>
        </div>
      </section>

      <section class="board-wrap">
        <div id="board" class="board" role="grid" aria-label="Number puzzle board" data-size="4"></div>
        <div id="overlay" class="overlay" hidden>
          <div class="overlay-card">
            <p>Paused</p>
            <button id="btnResume" class="btn primary" aria-label="Resume game">Resume</button>
          </div>
        </div>
        <p class="help">Tip: Use arrow keys ◀ ▶ ▲ ▼ or click tiles next to the empty space.</p>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container">
        <p>For support, licensing, or custom development inquiries: <a href="mailto:help@rskworld.in">help@rskworld.in</a> • Phone/WhatsApp: +91 9330539277</p>
        <p>Website: <a href="https://rskworld.in" target="_blank" rel="noopener">RSK World</a> • Business Inquiries: <a href="mailto:help@rskworld.in">help@rskworld.in</a></p>
        <p>🤝 Contributing: Suggestions and improvements are welcome!</p>
      </div>
    </footer>

    <div id="celebration" class="celebration" aria-hidden="true"></div>

    <script src="./script.js" defer></script>
  </body>
  </html>


