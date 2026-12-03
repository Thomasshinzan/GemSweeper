import { MinerGame, rollStonesForSpots } from './miner.js?v=4';
import { Appraiser } from './appraiser.js?v=3';
import { RARITY_ORDER, rarityColor, createZukanEntry, recordAppraisal, pickLegacyZukan } from './zukanStore.js?v=1';

// セーブは Gem Sweeper 専用キーを使う。旧キー rgbMiner_* は RGB GemStone Museum と
// 共通で、同じブラウザだと所持金と図鑑を上書きし合うため分離した。
// 旧キーは移行時の読み取り専用で、二度と書き込まない（あちらのセーブを壊さないため）。
const SAVE_MONEY_KEY = 'gemSweeper_money';
const SAVE_ZUKAN_KEY = 'gemSweeper_zukan';
const LEGACY_MONEY_KEY = 'rgbMiner_money';
const LEGACY_ZUKAN_KEY = 'rgbMiner_zukan';

let money = 15000; 
const COST_MINING_RIGHT = 5000; 
const COST_HIRE_MINER = 10000; 
let zukanData = {}; 
let previousScreen = null; 

let isBotayamaMode = false;
let isHiredMode = false; 

const moneyDisplay = document.getElementById('money-display');
const startMoneyDisplay = document.getElementById('start-money-display');
const screenMining = document.getElementById('mining-screen');
const screenAppraisal = document.getElementById('appraisal-screen');
const screenZukan = document.getElementById('zukan-screen'); 

const startOverlay = document.getElementById('start-overlay');
const miningArea = document.getElementById('mining-area');
const mineTitle = document.getElementById('mine-title');

const btnNormalMine = document.getElementById('btn-normal-mine');
const btnBotayama = document.getElementById('btn-botayama');
const btnHireMiner = document.getElementById('btn-hire-miner'); 

const btnGotoAppraisal = document.getElementById('goto-appraisal-btn');
const btnSellReturn = document.getElementById('sell-return-btn');
const btnNavZukan = document.getElementById('nav-zukan-btn');
const btnStartZukan = document.getElementById('start-zukan-btn');
const btnZukanBack = document.getElementById('zukan-back-btn'); 
const btnResetData = document.getElementById('reset-data-btn'); 

const focusVisual = document.getElementById('focus-visual');
const focusName = document.getElementById('focus-name');
const focusCarat = document.getElementById('focus-carat');
const focusClarity = document.getElementById('focus-clarity'); 
const focusPurity = document.getElementById('focus-purity');   
const focusPrice = document.getElementById('focus-price');     
const appraisalBottom = document.getElementById('appraisal-bottom');
const sessionTotalDisplay = document.getElementById('session-total-display');

const zukanFocusVisual = document.getElementById('zukan-focus-visual');
const zukanFocusName = document.getElementById('zukan-focus-name');
const zukanFocusPrice = document.getElementById('zukan-focus-price');

const customAlertOverlay = document.getElementById('custom-alert-overlay');
const closeAlertBtn = document.getElementById('close-alert-btn');

const confirmOverlay = document.getElementById('confirm-overlay');
const confirmYesBtn = document.getElementById('confirm-yes-btn');
const confirmNoBtn = document.getElementById('confirm-no-btn');

let alertOkAction = null;

// ゲーム内ダイアログ（ブラウザ標準の alert は使わない）
function showCustomAlert(message, onOk = null) {
  const msgEl = document.getElementById('custom-alert-message');
  if (msgEl) msgEl.innerHTML = message;
  alertOkAction = onOk;
  if (customAlertOverlay) customAlertOverlay.style.display = 'flex';
}

if (closeAlertBtn) {
  closeAlertBtn.addEventListener('click', () => {
    if (customAlertOverlay) customAlertOverlay.style.display = 'none';
    if (alertOkAction) {
      const action = alertOkAction;
      alertOkAction = null;
      action();
    }
  });
}

function onMiningComplete() {
  showCustomAlert('すべての宝石スポット（10箇所）の探索が完了しました！<br>採掘を終了して鑑定所へ向かいましょう。');
}

const appraiser = new Appraiser();
const miner = new MinerGame(
  document.getElementById('board'),
  document.getElementById('flag-count'),
  onMiningComplete
);

function updateMoneyDisplay() {
  moneyDisplay.textContent = money.toLocaleString();
  if (startMoneyDisplay) startMoneyDisplay.textContent = money.toLocaleString();
}

// 上部バー（所持金・図鑑ボタン）は、スタート画面と図鑑画面では隠す。
// スタート画面にはタイトル・図鑑ボタン・所持金を縦に並べているため。
function refreshHeader() {
  const header = document.getElementById('header');
  if (!header) return;
  const onZukan = screenZukan.classList.contains('active');
  const onStart = screenMining.classList.contains('active') && miningArea.style.display === 'none';
  header.style.display = (!onZukan && !onStart) ? 'flex' : 'none';
}

function showScreen(screenEl) {
  document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
  screenEl.classList.add('active');
  refreshHeader();
}

function saveData() {
  localStorage.setItem(SAVE_MONEY_KEY, money.toString());

  const zukanToSave = {};
  for (const key in zukanData) {
    const e = zukanData[key];
    zukanToSave[key] = {
      discovered: e.discovered,
      maxPrice: e.maxPrice,
      maxPurity: e.maxPurity,
      bestCarat: e.bestCarat,
      bestClarity: e.bestClarity
    };
  }
  localStorage.setItem(SAVE_ZUKAN_KEY, JSON.stringify(zukanToSave));
}

function applyZukanSave(parsed) {
  for (const key in parsed) {
    if (zukanData[key]) {
      zukanData[key].discovered = !!parsed[key].discovered;
      zukanData[key].maxPrice = parsed[key].maxPrice || 0;
      zukanData[key].maxPurity = parsed[key].maxPurity || 0;
      zukanData[key].bestCarat = parsed[key].bestCarat || 0;
      zukanData[key].bestClarity = parsed[key].bestClarity || '-';
    }
  }
}

function loadSaveData() {
  let savedMoney = localStorage.getItem(SAVE_MONEY_KEY);
  if (savedMoney === null) {
    savedMoney = localStorage.getItem(LEGACY_MONEY_KEY); // 旧キーからの移行
  }
  if (savedMoney !== null) {
    const parsedMoney = parseInt(savedMoney, 10);
    if (!Number.isNaN(parsedMoney)) money = parsedMoney;
  }

  const savedZukan = localStorage.getItem(SAVE_ZUKAN_KEY);
  if (savedZukan) {
    applyZukanSave(JSON.parse(savedZukan));
  } else {
    // 旧キーからの移行：Gem Sweeper 形式（maxPrice を持つ）のエントリだけ取り込む
    const legacyZukan = localStorage.getItem(LEGACY_ZUKAN_KEY);
    if (legacyZukan) {
      applyZukanSave(pickLegacyZukan(JSON.parse(legacyZukan)));
    }
  }
}

document.getElementById('tool-dig').addEventListener('click', (e) => {
  miner.setMode('dig');
  e.target.classList.add('active');
  document.getElementById('tool-flag').classList.remove('active');
});
document.getElementById('tool-flag').addEventListener('click', (e) => {
  miner.setMode('flag');
  e.target.classList.add('active');
  document.getElementById('tool-dig').classList.remove('active');
});

async function startApp() {
  const loaded = await appraiser.loadGemData();
  if (!loaded) {
    // 宝石データがないと全てクズ石になり図鑑も空になるため、知らせて再読み込みしてもらう
    showCustomAlert('宝石データ（gem.json）の読み込みに失敗しました。<br>通信状態を確認して、OKを押して再読み込みしてください。', () => location.reload());
    return;
  }
  appraiser.gemData.forEach(gem => {
    zukanData[gem.id] = { ...createZukanEntry(), ref: gem };
  });
  
  loadSaveData();
  updateMoneyDisplay();
  refreshHeader();
}

btnNormalMine.addEventListener('click', () => {
  if (money < COST_MINING_RIGHT) {
    showCustomAlert("所持金が足りません。");
    return;
  }
  money -= COST_MINING_RIGHT;
  saveData(); 
  
  isBotayamaMode = false;
  isHiredMode = false;
  mineTitle.textContent = "通常鉱山";
  updateMoneyDisplay();
  startOverlay.style.display = 'none';
  miningArea.style.display = 'block';
  refreshHeader();
  miner.init();
});

btnBotayama.addEventListener('click', () => {
  isBotayamaMode = true;
  isHiredMode = false;
  mineTitle.textContent = "ボタ山（廃鉱）";
  startOverlay.style.display = 'none';
  miningArea.style.display = 'block';
  refreshHeader();
  miner.init();
});

btnHireMiner.addEventListener('click', () => {
  if (money < COST_HIRE_MINER) {
    showCustomAlert("所持金が足りません。");
    return;
  }
  money -= COST_HIRE_MINER;
  saveData(); 
  
  isBotayamaMode = false;
  isHiredMode = true; 
  updateMoneyDisplay();
  
  setupAppraisalRoom(rollStonesForSpots(10));
  showScreen(screenAppraisal);
});

btnGotoAppraisal.addEventListener('click', () => {
  const securedSpots = miner.finishAndGetSecuredGems();
  // 原石の総数は鑑定所で初めて分かる（1箇所から1〜3個の抽選）
  setupAppraisalRoom(rollStonesForSpots(securedSpots));
  showScreen(screenAppraisal);
});

function openZukan() {
  previousScreen = document.querySelector('.screen.active');
  renderZukan();
  showScreen(screenZukan);
}

btnNavZukan.addEventListener('click', openZukan);
if (btnStartZukan) btnStartZukan.addEventListener('click', openZukan);

btnZukanBack.addEventListener('click', () => {
  if (previousScreen) showScreen(previousScreen);
});

btnResetData.addEventListener('click', () => {
  confirmOverlay.style.display = 'flex';
});

confirmNoBtn.addEventListener('click', () => {
  confirmOverlay.style.display = 'none';
});

confirmYesBtn.addEventListener('click', () => {
  // 消すのは Gem Sweeper 専用キーだけ（旧キーは RGB GemStone Museum の領域）
  localStorage.removeItem(SAVE_MONEY_KEY);
  localStorage.removeItem(SAVE_ZUKAN_KEY);

  money = 15000;
  Object.values(zukanData).forEach(entry => {
    const fresh = createZukanEntry();
    entry.discovered = fresh.discovered;
    entry.maxPrice = fresh.maxPrice;
    entry.maxPurity = fresh.maxPurity;
    entry.bestCarat = fresh.bestCarat;
    entry.bestClarity = fresh.bestClarity;
  });
  
  updateMoneyDisplay();
  renderZukan();
  confirmOverlay.style.display = 'none';
});

function renderZukan() {
  const container = document.getElementById('zukan-list-container');
  container.innerHTML = '';

  zukanFocusVisual.className = 'focus-gem empty';
  zukanFocusVisual.style.backgroundColor = '';
  zukanFocusName.textContent = '宝石を選択してください';
  zukanFocusName.style.color = '#fff';
  zukanFocusPrice.textContent = '最高純度: ---%';
  zukanFocusPrice.style.color = '#55ff55';

  const allEntries = Object.values(zukanData);
  const discoveredCount = allEntries.filter(e => e.discovered).length;
  const progressEl = document.getElementById('zukan-progress');
  if (progressEl) {
    progressEl.textContent = `収集率: ${discoveredCount} / ${allEntries.length}`;
  }

  RARITY_ORDER.forEach(rarity => {
    const gemsInRarity = allEntries.filter(e => e.ref.rarity === rarity);
    if (gemsInRarity.length === 0) return;

    const section = document.createElement('div');
    section.className = `rarity-section section-${rarity}`;

    const header = document.createElement('div');
    header.className = `rarity-header header-${rarity}`;
    const discInRarity = gemsInRarity.filter(e => e.discovered).length;
    header.textContent = `[${rarity}] ${discInRarity} / ${gemsInRarity.length}`;
    section.appendChild(header);

    const grid = document.createElement('div');
    grid.className = 'rarity-grid';

    gemsInRarity.forEach(entry => {
      const slot = document.createElement('div');
      slot.className = 'zukan-slot';
      const gem = entry.ref;

      if (entry.discovered) {
        const gemEl = document.createElement('div');
        gemEl.className = 'gem-visual';
        gemEl.style.backgroundColor = `rgb(${gem.r}, ${gem.g}, ${gem.b})`;
        slot.appendChild(gemEl);
      }

      slot.addEventListener('click', () => {
        if (entry.discovered) {
          zukanFocusVisual.className = 'focus-gem';
          zukanFocusVisual.style.backgroundColor = `rgb(${gem.r}, ${gem.g}, ${gem.b})`;

          const nameMatch = gem.name.match(/^(.*?)\s*\((.*)\)\s*$/);
          if (nameMatch) {
            const jpName = nameMatch[1];
            const enName = nameMatch[2];
            const jpClass = jpName.length >= 13 ? 'zukan-name-jp long' : 'zukan-name-jp';
            const enClass = enName.length >= 21 ? 'zukan-name-en long' : 'zukan-name-en';
            zukanFocusName.innerHTML = `<span class="${jpClass}">${jpName}</span><span class="${enClass}">(${enName})</span>`;
          } else {
            zukanFocusName.textContent = gem.name;
          }
          zukanFocusName.style.color = '#d4af37';

          if (entry.maxPurity > 0) {
            zukanFocusPrice.innerHTML = `<span style="color:${rarityColor(gem.rarity)}; margin-right:10px;">[${gem.rarity}]</span>最高純度: ${entry.maxPurity.toFixed(1)}%<br><span class="zukan-sub">${entry.bestCarat} ct / 透明度: ${entry.bestClarity}</span><br>最高額: ${entry.maxPrice.toLocaleString()} G`;
          } else {
            // 旧セーブから移行した記録は純度記録を持たない
            zukanFocusPrice.innerHTML = `<span style="color:${rarityColor(gem.rarity)}; margin-right:10px;">[${gem.rarity}]</span>最高純度: ---%<br>最高額: ${entry.maxPrice.toLocaleString()} G`;
          }
        } else {
          zukanFocusVisual.className = 'focus-gem empty';
          zukanFocusVisual.style.backgroundColor = '';
          zukanFocusName.textContent = '？？？';
          zukanFocusName.style.color = '#777';
          zukanFocusPrice.textContent = '最高純度: ---%';
        }
      });

      grid.appendChild(slot);
    });

    section.appendChild(grid);
    container.appendChild(section);
  });
}

function setupAppraisalRoom(gemCount) {
  focusVisual.className = 'focus-gem empty';
  focusVisual.style.backgroundColor = '';
  focusName.style.color = '#fff';
  focusName.innerHTML = `未鑑定の原石: ${gemCount}個`;
  focusCarat.textContent = '- ct';
  focusClarity.textContent = `透明度: -`;
  focusPurity.textContent = `純度: -%`;
  focusPrice.innerHTML = '0 G';
  focusPrice.style.color = '#fff';
  
  appraisalBottom.innerHTML = '';
  let currentSessionTotal = 0; 
  let revealedTotal = 0;       
  sessionTotalDisplay.textContent = '0';

  for (let i = 0; i < gemCount; i++) {
    const roughStone = document.createElement('div');
    roughStone.className = 'rough-stone';
    
    const gemResult = appraiser.appraiseOne(isBotayamaMode, isHiredMode);
    currentSessionTotal += gemResult.price; 
    
    let isRevealed = false;

    roughStone.addEventListener('click', () => {
      // 💡 バッジ用の判定フラグ
      let isNew = false;
      let isHighScore = false;

      if (!isRevealed) {
        isRevealed = true;
        revealedTotal += gemResult.price;
        sessionTotalDisplay.textContent = revealedTotal.toLocaleString();
        
        roughStone.style.backgroundColor = `rgb(${gemResult.r}, ${gemResult.g}, ${gemResult.b})`;
        if (!gemResult.isKuzu) {
          roughStone.classList.add('gem-visual-appraised');
        } else {
          roughStone.classList.add('kuzu-appraised');
        }
        roughStone.classList.add('appraised');

        // 💡 記録の判定と保存（RGB方式：純度記録が更新されたら High Score）
        if (!gemResult.isKuzu && gemResult.id) {
          const zEntry = zukanData[gemResult.id];
          const rec = recordAppraisal(zEntry, gemResult);
          isNew = rec.isNew;
          isHighScore = rec.isPurityRecord;
          saveData();
        }
      }
      
      focusVisual.style.backgroundColor = `rgb(${gemResult.r}, ${gemResult.g}, ${gemResult.b})`;
      if (!gemResult.isKuzu) {
        focusVisual.className = 'focus-gem';
      } else {
        focusVisual.className = 'focus-gem kuzu-focus';
      }
      
      // 💡 名前の表示（レアリティタグ・Newバッジ付き）
      let nameHtml = gemResult.name;
      if (!gemResult.isKuzu && gemResult.rarity) {
        nameHtml = `<span style="color:${rarityColor(gemResult.rarity)}; margin-right:8px;">[${gemResult.rarity}]</span>` + nameHtml;
      }
      if (isNew) {
        nameHtml += `<span class="badge-new">New!!</span>`;
      }
      focusName.innerHTML = nameHtml;
      focusName.style.color = gemResult.isKuzu ? '#aaa' : '#ffd700';

      focusCarat.textContent = `${gemResult.carat} ct`;
      focusClarity.textContent = `透明度: ${gemResult.clarity}`;
      focusPurity.textContent = gemResult.isKuzu ? `純度: -` : `純度: ${gemResult.purity}%`;
      
      // 💡 価格の表示（HighScoreバッジ付き）
      let priceHtml = `${gemResult.price.toLocaleString()} G`;
      if (isHighScore && !isNew) { // 初発見の時はNewを優先し、価格更新の時だけHighScoreを出す
        priceHtml += `<span class="badge-high">High Score!!</span>`;
      }
      focusPrice.innerHTML = priceHtml;
      focusPrice.style.color = gemResult.isKuzu ? '#aaa' : '#55ff55';
    });

    appraisalBottom.appendChild(roughStone);
  }

  btnSellReturn.onclick = () => {
    money += currentSessionTotal;
    saveData(); 
    
    mineTitle.textContent = "採掘先を選択してください"; 
    updateMoneyDisplay();
    startOverlay.style.display = 'block';
    miningArea.style.display = 'none';
    showScreen(screenMining);
  };
}

startApp();
