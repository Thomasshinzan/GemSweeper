// 確保したスポット数から原石の総数を抽選する（1箇所から1〜3個: 70% / 25% / 5%）
export function rollStonesForSpots(spots) {
  let total = 0;
  for (let i = 0; i < spots; i++) {
    const r = Math.random();
    total += r < 0.70 ? 1 : (r < 0.95 ? 2 : 3);
  }
  return total;
}

export class MinerGame {
  constructor(boardEl, staminaEl, flagCountEl, onComplete) {
    this.boardEl = boardEl;
    this.staminaEl = staminaEl;
    this.flagCountEl = flagCountEl;
    this.onComplete = onComplete;
    this.rows = 8;
    this.cols = 8;
    this.totalGems = 10;
    this.maxStamina = 20;
    
    this.stamina = this.maxStamina;
    this.board = [];
    this.gameOver = false;
    this.currentMode = 'dig';
    this.notified = false;
  }

  setMode(mode) {
    this.currentMode = mode;
  }

  init() {
    this.board = [];
    this.boardEl.innerHTML = '';
    this.stamina = this.maxStamina;
    this.staminaEl.textContent = this.stamina;
    if (this.flagCountEl) this.flagCountEl.textContent = '0';
    this.gameOver = false;
    this.notified = false;

    for (let r = 0; r < this.rows; r++) {
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        row.push({ isGem: false, isOpen: false, isFlagged: false, neighborGems: 0 });
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.addEventListener('click', () => this.handleCellClick(r, c));
        this.boardEl.appendChild(cell);
      }
      this.board.push(row);
    }

    let placed = 0;
    while (placed < this.totalGems) {
      let r = Math.floor(Math.random() * this.rows);
      let c = Math.floor(Math.random() * this.cols);
      if (!this.board[r][c].isGem) {
        this.board[r][c].isGem = true;
        placed++;
      }
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.board[r][c].isGem) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            let nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.board[nr][nc].isGem) {
              count++;
            }
          }
        }
        this.board[r][c].neighborGems = count;
      }
    }
  }

  handleCellClick(r, c) {
    const cellData = this.board[r][c];

    // 確保（旗）はスタミナを消費しないので、ツルハシが尽きた後でも操作できる
    if (this.currentMode === 'flag') {
      if (!cellData.isOpen) {
        cellData.isFlagged = !cellData.isFlagged;
        this.render();
      }
      return;
    }

    if (this.gameOver) return;
    if (cellData.isOpen || cellData.isFlagged) return;

    this.stamina--;
    this.staminaEl.textContent = this.stamina;

    if (cellData.isGem) {
      cellData.isOpen = true; 
    } else {
      this.openCell(r, c);
    }

    this.render();

    if (this.stamina <= 0) {
      this.gameOver = true;
    }
  }

  openCell(r, c) {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return;
    const cellData = this.board[r][c];
    if (cellData.isOpen || cellData.isFlagged || cellData.isGem) return;

    cellData.isOpen = true;
    if (cellData.neighborGems === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          this.openCell(r + dr, c + dc);
        }
      }
    }
  }

  render() {
    let currentFlags = 0;
    let discoveredGems = 0; // 💡 実際の宝石（確保済み＋破壊済み）のカウント用

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cellData = this.board[r][c];
        const cellEl = this.boardEl.children[r * this.cols + c];
        
        if (cellData.isOpen) {
          cellEl.classList.add('open');
          if (cellData.isGem) {
            cellEl.classList.add('shattered');
            cellEl.textContent = '💥';
            discoveredGems++; // 💡 砕いてしまった宝石をカウント
          } else {
            cellEl.textContent = cellData.neighborGems > 0 ? cellData.neighborGems : '';
          }
        } else {
          cellEl.textContent = cellData.isFlagged ? '🚩' : '';
          if (cellData.isFlagged) {
            currentFlags++;
            if (cellData.isGem) {
              discoveredGems++; // 💡 正解のマスに立てた旗のみをカウント
            }
          }
        }
      }
    }

    if (this.flagCountEl) {
      this.flagCountEl.textContent = currentFlags;
    }

    // 💡 誤った旗を含めず、正しく発見された宝石の数が目標数に達したかで判定
    if (discoveredGems >= this.totalGems && !this.notified) {
      this.notified = true;
      setTimeout(() => {
        if (typeof this.onComplete === 'function') {
          this.onComplete();
        } else {
          alert("すべての宝石スポット（10箇所）の探索が完了しました！\n採掘を終了して鑑定所へ向かいましょう。");
        }
      }, 100);
    }
  }

  finishAndGetSecuredGems() {
    this.gameOver = true;
    let count = 0;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.board[r][c].isFlagged && this.board[r][c].isGem) {
          count++;
        }
      }
    }
    return count;
  }
}
