// Game initialized at the bottom of the file

class Stellar2048 {
    constructor() {
        this.gridSize = 4;
        this.grid = [];
        this.score = 0;
        this.bestScore = parseInt(localStorage.getItem('stellar2048-best')) || 0;
        this.over = false;
        this.won = false;
        this.keepPlaying = false;
        this.autoPlayInterval = null;
        this.isAutoPlaying = false;
        this.isEasyMode = false;

        // Background Stars
        this.starBg = new StarBackground('star-canvas');
        this.starBg.animate();

        this.tileContainer = document.querySelector('.game-board');
        this.scoreDisplay = document.getElementById('score');
        this.bestScoreDisplay = document.getElementById('best-score');
        this.messageContainer = document.querySelector('.game-message');

        // Initialize displays
        this.bestScoreDisplay.textContent = this.bestScore;

        this.setupInput();
        this.setupTouch();
        this.createStars();
        this.init();
    }

    createStars() {
        const starContainer = document.querySelector('.star-background');
        if (!starContainer) return;

        // Create 3 layers of stars
        const layers = [
            { id: 'stars', count: 100, size: 1, speed: 50 },
            { id: 'stars2', count: 50, size: 2, speed: 100 },
            { id: 'stars3', count: 25, size: 3, speed: 150 }
        ];

        layers.forEach(layer => {
            const el = document.getElementById(layer.id);
            if (!el) return;

            let boxShadows = [];
            for (let i = 0; i < layer.count; i++) {
                const x = Math.floor(Math.random() * window.innerWidth);
                const y = Math.floor(Math.random() * window.innerHeight);
                boxShadows.push(`${x}px ${y}px #FFF`);
            }

            el.style.boxShadow = boxShadows.join(', ');
            // We need to update the after pseudo element too for seamless scrolling matches
            // Actually, manipulating pseudo-elements via JS is hard. 
            // Instead, I'll just rely on the 'box-shadow' being set on the main element.
            // The animation moves the div up. The shadow needs to be duplicated for the loop.
            // The CSS animation uses 'transform: translateY'.
            // To make it loop perfectly, the 'after' element usually mirrors the shadows.
            // Let's just create a style element to insert the keyframes properly or update the style rule?
            // Simpler: Just make the stars extremely tall or use a pattern?
            // Let's stick to generating static stars on start. 
            // The animation in CSS moves the *element*. The 'after' element is moved by CSS too.
            // I should inject a CSS rule for the box-shadow so it applies to ::after as well?
            // "content: ' '; ... box-shadow: inherited?" No.

            // Alternative: Simply create many individual star divs? 
            // 200 divs is cheap for modern browsers.
            // But the current CSS uses the single-div box-shadow trick which is performant.
            // I will update the style attribute of the element. 
            // To fix the loop, I need the ::after to have same shadows.
            // I cannot easily set ::after styles from JS.

            // Plan B: Create many small div stars with simple CSS animations.
            // It allows twinkling easily.
        });

        // Implementation Plan B: Individual Star Elements for better quality
        starContainer.innerHTML = ''; // Clear the box-shadow holders
        const starCount = 150;
        for (let i = 0; i < starCount; i++) {
            const star = document.createElement('div');
            star.classList.add('star');
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            const size = Math.random() * 2 + 1;
            const duration = Math.random() * 3 + 2;
            const delay = Math.random() * 5;

            star.style.left = `${x}%`;
            star.style.top = `${y}%`;
            star.style.width = `${size}px`;
            star.style.height = `${size}px`;
            star.style.animationDuration = `${duration}s`;
            star.style.animationDelay = `${delay}s`;

            starContainer.appendChild(star);
        }
    }


    init() {
        this.grid = Array(this.gridSize).fill(null).map(() => Array(this.gridSize).fill(null));
        this.score = 0;
        this.over = false;
        this.won = false;
        this.keepPlaying = false;
        this.updateScore(0);
        this.clearContainer();
        this.addStartTiles();

        document.getElementById('game-over').classList.add('hidden');
        const winOverlay = document.getElementById('game-won');
        winOverlay.classList.add('hidden');
        winOverlay.classList.remove('leaving');

        // Listeners for overlay buttons
        document.getElementById('retry-btn').onclick = () => this.restart();
        document.getElementById('keep-playing-btn').onclick = () => this.continueGame();
        document.getElementById('new-game-btn').onclick = () => this.restart();

        const easyBtn = document.getElementById('easy-mode-btn');
        if (easyBtn) {
            easyBtn.onclick = (e) => { e.stopPropagation(); this.toggleEasyMode(); };
        }

        // Overlay Escape Logic (Click background to exit)
        const overlays = ['game-over', 'game-won'];
        overlays.forEach(id => {
            const overlay = document.getElementById(id);
            overlay.onclick = (e) => {
                if (e.target === overlay) {
                    this.closeOverlay(id);
                }
            };
        });

        // Set up WIN New Game button
        const winNewBtn = document.getElementById('new-game-btn-win');
        if (winNewBtn) winNewBtn.onclick = () => this.restart();

        // Fix Missing Auto Play Button
        const autoBtn = document.getElementById('auto-play-btn');
        if (autoBtn) autoBtn.onclick = (e) => { e.stopPropagation(); this.toggleAutoPlay(); };

        this.stopAutoPlay();
        this.disableEasyMode();
    }

    closeOverlay(id) {
        const overlay = document.getElementById(id);
        overlay.classList.add('leaving');
        setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.classList.remove('leaving');
        }, 600);
    }

    restart() {
        this.init();
    }

    continueGame() {
        this.keepPlaying = true;
        const winOverlay = document.getElementById('game-won');
        winOverlay.classList.add('leaving');

        // Wait for animation to finish (600ms in CSS)
        setTimeout(() => {
            winOverlay.classList.add('hidden');
            winOverlay.classList.remove('leaving');
        }, 600);
    }

    toggleEasyMode() {
        if (this.isEasyMode) {
            this.disableEasyMode();
        } else {
            this.enableEasyMode();
        }
    }

    enableEasyMode() {
        // Optional: Stop auto play if enabling easy mode manually
        if (this.isAutoPlaying) this.stopAutoPlay();

        this.isEasyMode = true;
        const easyBtn = document.getElementById('easy-mode-btn');
        if (easyBtn) {
            easyBtn.classList.add('active');
        }
    }

    disableEasyMode() {
        this.isEasyMode = false;
        const easyBtn = document.getElementById('easy-mode-btn');
        if (easyBtn) {
            easyBtn.classList.remove('active');
        }
    }

    toggleAutoPlay() {
        const autoBtn = document.getElementById('auto-play-btn');
        if (this.isAutoPlaying) {
            this.stopAutoPlay();
        } else {
            this.startAutoPlay();
        }
    }

    startAutoPlay() {
        if (this.over || (this.won && !this.keepPlaying)) return;

        this.disableEasyMode(); // Disable Easy Mode when starting Auto Play

        this.isAutoPlaying = true;
        const autoBtn = document.getElementById('auto-play-btn');
        autoBtn.textContent = "停止自動";
        autoBtn.classList.add('active');
        this.tileContainer.classList.add('auto-mode'); // Enable fast animations

        this.autoStep();
    }

    stopAutoPlay() {
        this.isAutoPlaying = false;
        const autoBtn = document.getElementById('auto-play-btn');
        if (autoBtn) {
            autoBtn.textContent = "自動遊玩";
            autoBtn.classList.remove('active');
        }
        this.tileContainer.classList.remove('auto-mode'); // Disable fast animations

        if (this.autoPlayInterval) {
            clearTimeout(this.autoPlayInterval);
            this.autoPlayInterval = null;
        }
    }

    autoStep() {
        if (!this.isAutoPlaying || this.over || (this.won && !this.keepPlaying)) {
            this.stopAutoPlay();
            return;
        }

        let bestMove = this.getBestMoveAI();

        // Fallback Mechanism (Never Stop!)
        if (bestMove === -1) {
            const greedyMove = this.getBasicMove();
            if (greedyMove !== -1) {
                bestMove = greedyMove;
            } else {
                const available = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
                for (let dir of available) {
                    if (this.canMove(this.getVector(dir).x, this.getVector(dir).y)) {
                        bestMove = dir;
                        break;
                    }
                }
            }
        }

        if (bestMove !== -1) {
            const vector = this.getVector(bestMove);
            const moved = this.move(vector.x, vector.y, true);
            if (moved) {
                setTimeout(() => this.afterMove(), 100);
                this.autoPlayInterval = setTimeout(() => this.autoStep(), 220);
                return;
            }
        }

        if (!this.movesAvailable()) {
            this.stopAutoPlay();
        } else {
            this.autoPlayInterval = setTimeout(() => this.autoStep(), 220);
        }
    }

    getBasicMove() {
        // Simple 1-step lookahead max score
        let bestScore = -Infinity;
        let bestDir = -1;
        for (let i = 0; i < 4; i++) {
            let vec = this.getVector(i);
            let res = this.simulateMove(this.grid, vec);
            if (res.moved) {
                let score = this.evaluateGrid(res.grid);
                if (score > bestScore) {
                    bestScore = score;
                    bestDir = i;
                }
            }
        }
        return bestDir;
    }

    movesAvailable() {
        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                if (!this.grid[x][y]) return true; // Empty cell available

                const tile = this.grid[x][y];
                // Check for possible merges with neighbors
                const directions = [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }];
                for (let dir of directions) {
                    const nx = x + dir.x;
                    const ny = y + dir.y;
                    if (this.withinBounds({ x: nx, y: ny })) {
                        const neighbor = this.grid[nx][ny];
                        if (neighbor && neighbor.value === tile.value) return true; // Merge possible
                    }
                }
            }
        }
        return false; // No empty cells and no merges possible
    }

    // Expectimax AI Implementation
    // Superhuman AI with Transposition Table
    getBestMoveAI() {
        const emptyCount = this.getEmptyCells().length;

        // Adaptive Depth:
        // Huge Iteration capacity because we use a transposition table cache.
        // Depth 6 is usually enough for 99% win rate.
        let DEPTH = 4;
        if (emptyCount > 10) DEPTH = 3;      // Early game speed
        else if (emptyCount > 5) DEPTH = 5;  // Mid game
        else DEPTH = 6;                      // Late game deep think

        // Deep panic search
        if (emptyCount < 3) DEPTH = 7;

        this.transpositionTable = {}; // Reset cache each move

        let bestScore = -Infinity;
        let bestDirection = -1;

        const gridClone = this.grid.map(row => row.map(tile => tile ? { value: tile.value } : null));

        // Move Ordering: Try Monotonic directions first to prune alpha-beta (if we had it, but helps heuristic)
        // Usually Down/Right are preferred in our weight matrix logic.
        const dirs = [0, 1, 2, 3];

        for (let direction of dirs) {
            const vector = this.getVector(direction);
            const result = this.simulateMove(gridClone, vector);

            if (result.moved) {
                const score = this.expectimax(result.grid, DEPTH, false);
                if (score > bestScore) {
                    bestScore = score;
                    bestDirection = direction;
                }
            }
        }

        // Fallback: If AI sees death in all directions, just pick random valid move
        if (bestDirection === -1) {
            const fallback = this.getBasicMove(); // Use existing basic logic
            if (fallback !== -1) return fallback;
        }

        return bestDirection;
    }

    expectimax(grid, depth, isPlayer) {
        // Optimization: Transposition Table
        // Simple string hash of the grid state
        const stateKey = depth + "_" + isPlayer + "_" + JSON.stringify(grid); // JSON.stringify is slow but robust for JS
        if (this.transpositionTable[stateKey] !== undefined) {
            return this.transpositionTable[stateKey];
        }

        if (depth === 0) {
            const s = this.evaluateGrid(grid);
            this.transpositionTable[stateKey] = s;
            return s;
        }

        let resultScore = 0;

        if (isPlayer) {
            let bestScore = -Infinity;
            let movedAny = false;
            for (let direction = 0; direction < 4; direction++) {
                const vector = this.getVector(direction);
                const result = this.simulateMove(grid, vector);
                if (result.moved) {
                    movedAny = true;
                    const score = this.expectimax(result.grid, depth - 1, false);
                    bestScore = Math.max(bestScore, score);
                }
            }
            // Penalty for no moves (Death)
            resultScore = movedAny ? bestScore : -1000000;
        } else {
            // Chance Node
            let emptyCells = [];
            for (let x = 0; x < this.gridSize; x++)
                for (let y = 0; y < this.gridSize; y++)
                    if (!grid[x][y]) emptyCells.push({ x, y });

            if (emptyCells.length === 0) {
                resultScore = this.evaluateGrid(grid);
            } else {
                // Optimization: Pruning for Chance Nodes
                // If there are many empty cells, checking all is too slow.
                // But checking too few causes "surprise death".
                // We use dynamic limit.
                let limit = 4;
                if (depth >= 4) limit = 3;
                if (emptyCells.length > limit) {
                    emptyCells = emptyCells.sort(() => 0.5 - Math.random()).slice(0, limit);
                }

                let totalScore = 0;
                let totalWeight = 0;

                emptyCells.forEach(cell => {
                    // Try 2 (weight 0.9)
                    grid[cell.x][cell.y] = { value: 2 };
                    totalScore += this.expectimax(grid, depth - 1, true) * 0.9;
                    totalWeight += 0.9;

                    // Try 4 (weight 0.1) - Only if depth is enough, otherwise skip for speed
                    if (depth > 2) {
                        grid[cell.x][cell.y] = { value: 4 };
                        totalScore += this.expectimax(grid, depth - 1, true) * 0.1;
                        totalWeight += 0.1;
                    }

                    grid[cell.x][cell.y] = null;
                });
                resultScore = totalScore / totalWeight;
            }
        }

        this.transpositionTable[stateKey] = resultScore;
        return resultScore;
    }

    evaluateGrid(grid) {
        let score = 0;

        // 1. Monotonicity / Snake Pattern - EXTREME
        // We boost the gradient to ensure strict ordering.
        const weightMatrix = [
            [Math.pow(20, 15), Math.pow(20, 14), Math.pow(20, 13), Math.pow(20, 12)],
            [Math.pow(20, 8), Math.pow(20, 9), Math.pow(20, 10), Math.pow(20, 11)],
            [Math.pow(20, 7), Math.pow(20, 6), Math.pow(20, 5), Math.pow(20, 4)],
            [Math.pow(20, 0), Math.pow(20, 1), Math.pow(20, 2), Math.pow(20, 3)]
        ];

        let patternScore = 0;
        let maxTile = 0;
        let maxTilePos = { x: 0, y: 0 };

        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                if (grid[x][y]) {
                    const val = grid[x][y].value;
                    // Use log weight to prevent overflow but maintain ratio
                    // Actually, let's trust standard weights but strict
                    // patternScore += val * weightMatrix[y][x]; 
                    // To handle massive numbers without Infinity, we use log-based scoring or careful scaling.
                    // Let's use the explicit large weights but safeguard.
                    patternScore += val * (Math.pow(4, 15 - (y * 4 + x))); // Simplified monotonic

                    if (val > maxTile) {
                        maxTile = val;
                        maxTilePos = { x, y };
                    }
                }
            }
        }
        score += patternScore;

        // 2. KING PROTECTION: Corner Bonus
        // If Max Tile is NOT at [0,0] (or chosen corner), huge penalty.
        // We want it at [0,0] specifically based on our weights.
        if (maxTilePos.x === 0 && maxTilePos.y === 0) {
            score += maxTile * 20000;
        } else {
            // FATAL PENALTY: Losing the corner is death.
            score -= maxTile * 50000;
        }

        // 3. Smoothness & Merges
        let mergeScore = 0;
        let smoothnessPenalty = 0;

        for (let x = 0; x < 4; x++) {
            for (let y = 0; y < 4; y++) {
                if (grid[x][y]) {
                    // Check Right
                    if (x < 3 && grid[x + 1][y]) {
                        const v1 = grid[x][y].value;
                        const v2 = grid[x + 1][y].value;
                        if (v1 === v2) mergeScore += v1 * 100; // Stronger merge wish
                        smoothnessPenalty += Math.abs(Math.log2(v1) - Math.log2(v2));
                    }
                    // Check Down
                    if (y < 3 && grid[x][y + 1]) {
                        const v1 = grid[x][y].value;
                        const v2 = grid[x][y + 1].value;
                        if (v1 === v2) mergeScore += v1 * 100;
                        smoothnessPenalty += Math.abs(Math.log2(v1) - Math.log2(v2));
                    }
                }
            }
        }
        score += mergeScore;
        score -= smoothnessPenalty * 100; // HATE roughness

        // 4. Empty Cells (Survival)
        const emptyCells = this.getEmptyCellsFromGrid(grid);
        if (emptyCells.length > 0) score += emptyCells.length * 50000; // Survival is #1 priority after corner
        else score -= 10000000;

        return score;
    }

    getEmptyCellsFromGrid(grid) {
        let cells = [];
        for (let x = 0; x < this.gridSize; x++)
            for (let y = 0; y < this.gridSize; y++)
                if (!grid[x][y]) cells.push({ x, y });
        return cells;
    }

    simulateMove(sourceGrid, vector) {
        // Deep clone first or create new grid
        let grid = sourceGrid.map(row => row.map(t => t ? { ...t } : null));
        let moved = false;
        let score = 0;

        // Standard 2048 Move logic simulation (simplified)
        // We need traversal order
        let traversals = { x: [], y: [] };
        for (let pos = 0; pos < this.gridSize; pos++) traversals.x.push(pos);
        for (let pos = 0; pos < this.gridSize; pos++) traversals.y.push(pos);
        if (vector.x === 1) traversals.x.reverse();
        if (vector.y === 1) traversals.y.reverse();

        traversals.x.forEach(x => {
            traversals.y.forEach(y => {
                let tile = grid[x][y];
                if (tile) {
                    let cell = { x, y };
                    let next = { x: cell.x + vector.x, y: cell.y + vector.y };
                    while (
                        next.x >= 0 && next.x < this.gridSize &&
                        next.y >= 0 && next.y < this.gridSize &&
                        !grid[next.x][next.y]
                    ) {
                        cell = next;
                        next = { x: cell.x + vector.x, y: cell.y + vector.y };
                    }

                    // Check merge
                    let nextTile = (next.x >= 0 && next.x < this.gridSize && next.y >= 0 && next.y < this.gridSize) ? grid[next.x][next.y] : null;
                    if (nextTile && nextTile.value === tile.value && !nextTile.merged) {
                        // Merge
                        grid[x][y] = null;
                        grid[next.x][next.y] = { value: tile.value * 2, merged: true };
                        moved = true;
                    } else if (cell.x !== x || cell.y !== y) {
                        // Move
                        grid[x][y] = null;
                        grid[cell.x][cell.y] = tile;
                        moved = true;
                    }
                }
            });
        });

        // Clean merged flags
        grid.forEach(row => row.forEach(tile => { if (tile) delete tile.merged; }));

        return { grid, moved };
    }

    /* Deprecated Greedy AI */
    getBestMove() {
        // Priority: Down > Right > Left > Up (Trying to cluster bottom-right)
        const directions = [
            { x: 0, y: 1 },  // Down
            { x: 1, y: 0 },  // Right
            { x: -1, y: 0 }, // Left
            { x: 0, y: -1 }  // Up
        ];

        for (let dir of directions) {
            if (this.canMove(dir.x, dir.y)) return dir;
        }
        return null;
    }

    canMove(vx, vy) {
        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                const tile = this.grid[x][y];
                if (tile) {
                    const nx = x + vx;
                    const ny = y + vy;
                    if (this.withinBounds({ x: nx, y: ny })) {
                        const next = this.grid[nx][ny];
                        if (!next || next.value === tile.value) return true;
                    }
                }
            }
        }
        return false;
    }

    withinBounds(position) {
        return position.x >= 0 && position.x < this.gridSize &&
            position.y >= 0 && position.y < this.gridSize;
    }

    clearContainer() {
        // Keep the grid background cells if any (I didn't generate them in JS but they might be in HTML or CSS background)
        // In my HTML I set .game-board empty. I should create background grid cells.
        this.tileContainer.innerHTML = '';
        for (let i = 0; i < 16; i++) {
            const cell = document.createElement('div');
            cell.classList.add('grid-cell');
            this.tileContainer.appendChild(cell);
        }
    }

    addStartTiles() {
        this.addRandomTile();
        this.addRandomTile();
    }


    addRandomTile() {
        if (this.gridIsFull()) return;

        const cells = this.getEmptyCells();
        let cell;
        let value = Math.random() < 0.9 ? 2 : 4;

        if (!this.spawnHistory) this.spawnHistory = [];

        if ((this.isAutoPlaying || this.isEasyMode) && Math.random() < 0.85) {
            if (this.isEasyMode && !this.isAutoPlaying && Math.random() < 0.7) {
                let maxVal = 0;
                this.grid.flat().forEach(t => { if (t && t.value > maxVal) maxVal = t.value; });

                if (maxVal >= 16) {
                    let potentialValues = [];
                    let bestScore = -Infinity;
                    let bestCell = cells[0];
                    let bestValue = 2;

                    for (let c of cells) {
                        const repetitionCount = this.spawnHistory.filter(h => h.x === c.x && h.y === c.y).length;
                        if (repetitionCount >= 2) continue;

                        this.grid[c.x][c.y] = { value: 2 };
                        let score2 = this.evaluateGrid(this.grid);
                        score2 += this.calculateSafetyScore(c) * 2;
                        if (score2 > bestScore) {
                            bestScore = score2;
                            bestCell = c;
                            bestValue = 2;
                        }
                        this.grid[c.x][c.y] = null;

                        this.grid[c.x][c.y] = { value: 4 };
                        let score4 = this.evaluateGrid(this.grid);
                        score4 += this.calculateSafetyScore(c) * 2;
                        if (score4 > bestScore) {
                            bestScore = score4;
                            bestCell = c;
                            bestValue = 4;
                        }
                        this.grid[c.x][c.y] = null;
                    }

                    if (bestScore === -Infinity) {
                        bestCell = cells[Math.floor(Math.random() * cells.length)];
                    }

                    cell = bestCell;
                    value = bestValue;
                } else {
                    cell = cells[Math.floor(Math.random() * cells.length)];
                }

                const tile = new Tile(cell.x, cell.y, value);
                this.grid[cell.x][cell.y] = tile;
                this.addTileToDOM(tile, true);

                this.spawnHistory.push({ x: cell.x, y: cell.y });
                if (this.spawnHistory.length > 4) this.spawnHistory.shift();
                return;
            }
        }

        if (cells.length > 0) {
            cell = cells[Math.floor(Math.random() * cells.length)];
            const tile = new Tile(cell.x, cell.y, value);
            this.grid[cell.x][cell.y] = tile;
            this.addTileToDOM(tile, true);
        }
    }

    calculateSafetyScore(cell) {
        let safetyScore = 0;
        let maxVal = 0;
        this.grid.flat().forEach(t => { if (t && t.value > maxVal) maxVal = t.value; });

        const dirs = [{ x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 }];
        dirs.forEach(d => {
            let nx = cell.x + d.x, ny = cell.y + d.y;
            if (nx >= 0 && nx < this.gridSize && ny >= 0 && ny < this.gridSize) {
                let neighbor = this.grid[nx][ny];
                if (neighbor) {
                    if (neighbor.value >= maxVal / 2) safetyScore -= 50;
                    else safetyScore -= neighbor.value;
                } else {
                    safetyScore += 10;
                }
            }
        });
        return safetyScore;
    }

    addTileToDOM(tile, isNew = false) {
        const element = document.createElement('div');
        element.classList.add('tile', `tile-${tile.value}`);

        // Add digit-specific classes for font scaling
        const digitCount = tile.value.toString().length;
        if (digitCount >= 3) {
            element.classList.add(`tile-digits-${digitCount}`);
        }

        if (tile.value > 2048) element.classList.add('tile-super');

        element.textContent = tile.value;
        element.id = `tile-${tile.id}`; // Track DOM element

        this.setTilePosition(element, tile.x, tile.y);

        // Only add tile-new for brand new tiles, not merges
        if (isNew) {
            element.classList.add('tile-new');
        }

        this.tileContainer.appendChild(element);
        tile.element = element; // Link DOM to logic
    }

    setTilePosition(element, x, y) {
        // x is row (vertical), y is col (horizontal) or vice versa? 
        // Let's standardize: x is Col (0-3 left-right), y is Row (0-3 top-down)
        // Actually usually grid[x][y] -> x is col, y is row.
        // Let's assume grid[x][y] where x=column, y=row.

        // CSS Variables for calc
        // left = calc(var(--grid-gap) * (x + 1) + var(--tile-size) * x)
        // top = calc(var(--grid-gap) * (y + 1) + var(--tile-size) * y)

        element.style.left = `calc(var(--grid-gap) * ${x + 1} + var(--tile-size) * ${x})`;
        element.style.top = `calc(var(--grid-gap) * ${y + 1} + var(--tile-size) * ${y})`;
    }

    getEmptyCells() {
        const cells = [];
        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                if (!this.grid[x][y]) {
                    cells.push({ x, y });
                }
            }
        }
        return cells;
    }

    gridIsFull() {
        return this.getEmptyCells().length === 0;
    }

    setupInput() {
        document.addEventListener('keydown', (e) => {
            if (this.over || (this.won && !this.keepPlaying)) return;
            // Prevent rapid firing
            if (this.isMoving) return;

            let moved = false;
            switch (e.key) {
                case 'ArrowUp': moved = this.move(0, -1); break; // Up
                case 'ArrowRight': moved = this.move(1, 0); break; // Right
                case 'ArrowDown': moved = this.move(0, 1); break; // Down
                case 'ArrowLeft': moved = this.move(-1, 0); break; // Left
                case 'w': moved = this.move(0, -1); break;
                case 'd': moved = this.move(1, 0); break;
                case 's': moved = this.move(0, 1); break;
                case 'a': moved = this.move(-1, 0); break;
            }

            if (moved) {
                e.preventDefault();
                setTimeout(() => this.afterMove(), 150);
            }
        });
    }

    setupTouch() {
        let touchStartX = 0;
        let touchStartY = 0;

        this.tileContainer.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: false });

        this.tileContainer.addEventListener('touchend', (e) => {
            if (this.over || (this.won && !this.keepPlaying)) return;
            if (this.isMoving) return;

            let touchEndX = e.changedTouches[0].clientX;
            let touchEndY = e.changedTouches[0].clientY;

            let moved = false;

            let dx = touchEndX - touchStartX;
            let dy = touchEndY - touchStartY;

            if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal
                if (Math.abs(dx) > 30) {
                    if (dx > 0) moved = this.move(1, 0);
                    else moved = this.move(-1, 0);
                }
            } else {
                // Vertical
                if (Math.abs(dy) > 30) {
                    if (dy > 0) moved = this.move(0, 1);
                    else moved = this.move(0, -1);
                }
            }

            if (moved) setTimeout(() => this.afterMove(), 150);
            // e.preventDefault(); // Stop scrolling? Maybe not always desired.
        }, { passive: false });
    }

    move(vectorX, vectorY, isAuto = false) {
        if (this.isMoving && !isAuto) return false;

        // Vector: Up(0, -1), Right(1, 0), Down(0, 1), Left(-1, 0)
        let moved = false;

        // Define traversal order
        // If moving right (vectorX=1), process from rightmost (3) to left (0).
        // If moving down (vectorY=1), process from bottom (3) to top (0).
        let traversals = { x: [], y: [] };
        for (let pos = 0; pos < this.gridSize; pos++) traversals.x.push(pos);
        for (let pos = 0; pos < this.gridSize; pos++) traversals.y.push(pos);

        if (vectorX === 1) traversals.x = traversals.x.reverse();
        if (vectorY === 1) traversals.y = traversals.y.reverse();

        // Prepare merge state
        this.prepareTilesForMove();

        traversals.x.forEach(x => {
            traversals.y.forEach(y => {
                let cell = { x, y };
                let tile = this.grid[x][y];

                if (tile) {
                    let positions = this.findFarthestPosition(cell, vectorX, vectorY);
                    let next = this.withinBounds(positions.next) ? this.grid[positions.next.x][positions.next.y] : null;

                    if (next && next.value === tile.value && !next.mergedFrom) {
                        // Merge
                        const merged = new Tile(positions.next.x, positions.next.y, tile.value * 2);
                        merged.mergedFrom = [tile, next];

                        this.grid[x][y] = null;
                        this.grid[positions.next.x][positions.next.y] = merged;

                        // Update Logic for animation
                        tile.updatePosition(positions.next);

                        // Hide target tile immediately to prevent glow jumping/stacking
                        if (next.element) next.element.style.opacity = '0';

                        this.moveTileInDOM(tile); // Move visually to the target
                        // We do NOT add the new merged tile to DOM yet. We wait for transition.
                        // But we track it in the grid.

                        this.score += merged.value;
                        if (merged.value === 2048) this.won = true;
                        moved = true;
                    } else {
                        // Move
                        this.grid[x][y] = null;
                        this.grid[positions.farthest.x][positions.farthest.y] = tile;

                        if (x !== positions.farthest.x || y !== positions.farthest.y) {
                            tile.updatePosition(positions.farthest);
                            this.moveTileInDOM(tile);
                            moved = true;
                        }
                    }
                }
            });
        });

        if (moved) {
            this.isMoving = true;
            this.updateScore(this.score);
            return true;
        }
        return false;
    }

    prepareTilesForMove() {
        this.grid.flat().forEach(tile => {
            if (tile) {
                tile.mergedFrom = null;
                tile.savePosition();
            }
        });
    }

    findFarthestPosition(cell, vectorX, vectorY) {
        let previous;
        // The cell we are calculating moving FROM is 'cell'.
        // We look in direction vector.
        let current = { x: cell.x, y: cell.y };

        do {
            previous = current;
            current = { x: previous.x + vectorX, y: previous.y + vectorY };
        } while (
            this.withinBounds(current) &&
            this.grid[current.x][current.y] === null
        );

        return {
            farthest: previous,
            next: current // The one that blocked us (might be out of bounds or another tile)
        };
    }

    withinBounds(position) {
        return position.x >= 0 && position.x < this.gridSize &&
            position.y >= 0 && position.y < this.gridSize;
    }

    moveTileInDOM(tile) {
        if (tile.element) {
            this.setTilePosition(tile.element, tile.x, tile.y);
        }
    }

    afterMove() {
        // Cleanup merged tiles and update DOM
        let promises = [];

        // 1. Remove tiles that were merged (the 'mergedFrom' ones are now gone logically, need to remove from DOM)
        // 2. Add the NEW merged tiles to DOM (with pop effect)

        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                let tile = this.grid[x][y];
                if (tile) {
                    if (tile.mergedFrom) {
                        // Logic:
                        // The two 'mergedFrom' tiles are already at position (x,y) visually (because we moved them there).
                        // We remove them and add the new 'tile'.

                        tile.mergedFrom.forEach(merged => {
                            if (merged.element) merged.element.remove();
                        });

                        this.addTileToDOM(tile, false);
                        tile.element.classList.add('tile-merged');

                        // Remove class after animation to allow base idle animations (like 2048 pulse) to take over smoothly
                        const el = tile.element;
                        setTimeout(() => {
                            el.classList.remove('tile-merged');
                        }, 300);

                        tile.mergedFrom = null; // Clear
                    }
                }
            }
        }

        this.addRandomTile();

        if (!this.movesAvailable()) {
            this.over = true;
            const gameOver = document.getElementById('game-over');
            const finalScore = document.getElementById('final-score');

            // Check for tile > 2048
            let maxTile = 0;
            this.grid.flat().forEach(t => { if (t && t.value > maxTile) maxTile = t.value; });

            const titleEl = gameOver.querySelector('.win-title');
            const tagEl = gameOver.querySelector('.win-tag');

            if (maxTile > 2048) {
                if (titleEl) titleEl.textContent = "WIN";
                if (tagEl) tagEl.textContent = "LEGENDARY";
            } else {
                if (titleEl) titleEl.textContent = "LOST";
                if (tagEl) tagEl.textContent = "GAME OVER";
            }

            if (finalScore) finalScore.textContent = this.score;
            gameOver.classList.remove('hidden');
            this.stopAutoPlay();
        } else if (this.won && !this.keepPlaying) {
            // Delay the win popup so player can see the 2048 tile merge animation
            setTimeout(() => {
                const winOverlay = document.getElementById('game-won');
                const winNumber = winOverlay.querySelector('.win-number');
                if (winNumber) winNumber.textContent = "2048";
                winOverlay.classList.remove('hidden');
            }, 500);
        }

        this.isMoving = false; // Unlock input
    }

    movesAvailable() {
        return !this.gridIsFull() || this.tileMatchesAvailable();
    }

    tileMatchesAvailable() {
        for (let x = 0; x < this.gridSize; x++) {
            for (let y = 0; y < this.gridSize; y++) {
                let tile = this.grid[x][y];
                if (tile) {
                    for (let direction = 0; direction < 4; direction++) {
                        let vector = this.getVector(direction);
                        let cell = { x: x + vector.x, y: y + vector.y };
                        if (this.withinBounds(cell)) {
                            let other = this.grid[cell.x][cell.y];
                            if (other && other.value === tile.value) return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    getVector(direction) {
        const map = {
            0: { x: 0, y: -1 }, // Up
            1: { x: 1, y: 0 },  // Right
            2: { x: 0, y: 1 },  // Down
            3: { x: -1, y: 0 }  // Left
        };
        return map[direction];
    }

    updateScore(score) {
        this.scoreDisplay.textContent = score;

        // Dynamic Font Scaling
        const len = score.toString().length;
        if (len > 6) this.scoreDisplay.style.fontSize = '14px';
        else if (len > 5) this.scoreDisplay.style.fontSize = '16px';
        else if (len > 4) this.scoreDisplay.style.fontSize = '18px';
        else this.scoreDisplay.style.fontSize = '22px';

        if (score > this.bestScore) {
            this.bestScore = score;
            localStorage.setItem('stellar2048-best', score);
            this.bestScoreDisplay.textContent = this.bestScore;

            // Scale best score font
            const bestLen = this.bestScore.toString().length;
            if (bestLen > 6) this.bestScoreDisplay.style.fontSize = '14px';
            else if (bestLen > 5) this.bestScoreDisplay.style.fontSize = '16px';
            else if (bestLen > 4) this.bestScoreDisplay.style.fontSize = '18px';
            else this.bestScoreDisplay.style.fontSize = '22px';
        }
    }
}


class Tile {
    static idCounter = 0;
    constructor(x, y, value) {
        this.x = x;
        this.y = y;
        this.value = value || 2;
        this.previousPosition = null;
        this.mergedFrom = null;
        this.id = Tile.idCounter++;
        this.element = null;
    }

    savePosition() {
        this.previousPosition = { x: this.x, y: this.y };
    }

    updatePosition(position) {
        this.x = position.x;
        this.y = position.y;
    }
}

// Star Background Class for Constellation Effect
class StarBackground {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return; // Fail safe
        this.ctx = this.canvas.getContext('2d');
        this.stars = [];
        // Density based on screen size: 1 star per 100x100 pixels approx
        this.density = 10000;
        this.numStars = Math.floor((window.innerWidth * window.innerHeight) / this.density);
        if (this.numStars < 50) this.numStars = 50;
        if (this.numStars > 150) this.numStars = 150;

        this.maxDistance = 120;

        // Resize observer or listener
        // We store dimensions to calculate scale
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.initStars();
    }

    resize() {
        const oldW = this.width;
        const oldH = this.height;

        this.width = window.innerWidth;
        this.height = window.innerHeight;

        this.canvas.width = this.width;
        this.canvas.height = this.height;

        // Scale star positions
        if (this.stars.length > 0) {
            const scaleX = this.width / oldW;
            const scaleY = this.height / oldH;

            this.stars.forEach(s => {
                s.x *= scaleX;
                s.y *= scaleY;
            });
        }

        // Adjust number of stars dynamically? 
        // No, keep same stars to avoid popping, just respawn if density is too low?
        // Let's just keep them scaled, it looks smooth.
    }

    initStars() {
        this.stars = [];
        const colors = ['#ffffff', '#ffe9c4', '#d4fbff']; // White, warm, cold

        for (let i = 0; i < this.numStars; i++) {
            this.stars.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 0.2, // Slow drift
                vy: (Math.random() - 0.5) * 0.2,
                radius: Math.random() * 1.5 + 0.5,
                color: colors[Math.floor(Math.random() * colors.length)],
                alpha: Math.random(),
                alphaSpeed: (Math.random() * 0.02) + 0.005
            });
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        for (let i = 0; i < this.stars.length; i++) {
            let s = this.stars[i];

            // Twinkle Logic
            s.alpha += s.alphaSpeed;
            if (s.alpha > 1 || s.alpha < 0.2) s.alphaSpeed *= -1;
            let displayAlpha = Math.max(0.2, Math.min(1, s.alpha));

            // Draw Star
            this.ctx.fillStyle = s.color;
            this.ctx.globalAlpha = displayAlpha;
            this.ctx.beginPath();
            this.ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
            this.ctx.fill();

            // Movement
            s.x += s.vx;
            s.y += s.vy;

            // Boundary - Wrap around
            if (s.x < 0) s.x = this.canvas.width;
            if (s.x > this.canvas.width) s.x = 0;
            if (s.y < 0) s.y = this.canvas.height;
            if (s.y > this.canvas.height) s.y = 0;

            // Connection (Constellations)
            // Optimize: Only connect close stars with high opacity
            for (let j = i + 1; j < this.stars.length; j++) {
                let s2 = this.stars[j];
                let dist = Math.hypot(s.x - s2.x, s.y - s2.y);

                if (dist < this.maxDistance) {
                    // Line alpha depends on star brightness and distance
                    let lineAlpha = (1 - dist / this.maxDistance) * 0.3 * displayAlpha;
                    this.ctx.strokeStyle = `rgba(0, 212, 255, ${lineAlpha})`;
                    this.ctx.lineWidth = 0.5;
                    this.ctx.beginPath();
                    this.ctx.moveTo(s.x, s.y);
                    this.ctx.lineTo(s2.x, s2.y);
                    this.ctx.stroke();
                }
            }
        }
    }

    animate() {
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

// Initialize the game
window.onload = () => {
    window.game = new Stellar2048();
};
