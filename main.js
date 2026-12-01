import { MinerGame, rollStonesForSpots } from './miner.js?v=2';
import { Appraiser } from './appraiser.js';

let money = 15000; 
const COST_MINING_RIGHT = 5000; 
const COST_HIRE_MINER = 10000; 
let zukanData = {}; 
let previousScreen = null; 

let isBotayamaMode = false;
let isHiredMode = false; 

const moneyDisplay = document.getElementById('money-display');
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

if (closeAlertBtn) {
  closeAlertBtn.addEventListener('click', () => {
    if (customAlertOverlay) customAlertOverlay.style.display = 'none';
  });
}

function onMiningComplete() {
  if (customAlertOverlay) {
    customAlertOverlay.style.display = 'flex';
  } else {
    alert("すべての原石の探索が完了しました！\n鑑定所へ向かいましょう。");
  }
}

const appraiser = new Appraiser();
const miner = new MinerGame(
  document.getElementById('board'),
  document.getElementById('stamina'),
  document.getElementById('flag-count'),
  onMiningComplete
);

function updateMoneyDisplay() {
  moneyDisplay.textContent = money.toLocaleString();
}

function showScreen(screenEl) {
  document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
  screenEl.classList.add('active');
}

function saveData() {
  localStorage.setItem('rgbMiner_money', money.toString());
  
  const zukanToSave = {};
  for (const key in zukanData) {
    zukanToSave[key] = {
      discovered: zukanData[key].discovered,
      maxPrice: zukanData[key].maxPrice
    };
  }
  localStorage.setItem('rgbMiner_zukan', JSON.stringify(zukanToSave));
}

function loadSaveData() {
  const savedMoney = localStorage.getItem('rgbMiner_money');
  if (savedMoney !== null) {
    money = parseInt(savedMoney, 10);
  }
  
  const savedZukan = localStorage.getItem('rgbMiner_zukan');
  if (savedZukan) {
    const parsed = JSON.parse(savedZukan);
    for (const key in parsed) {
      if (zukanData[key]) {
        zukanData[key].discovered = parsed[key].discovered;
        zukanData[key].maxPrice = parsed[key].maxPrice;
      }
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
  await appraiser.loadGemData();
  appraiser.gemData.forEach(gem => {
    zukanData[gem.id] = { discovered: false, maxPrice: 0, ref: gem };
  });
  
  loadSaveData(); 
  updateMoneyDisplay();
}

btnNormalMine.addEventListener('click', () => {
  if (money < COST_MINING_RIGHT) {
    alert("所持金が足りません。");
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
  miner.init();
});

btnBotayama.addEventListener('click', () => {
  isBotayamaMode = true;
  isHiredMode = false;
  mineTitle.textContent = "ボタ山（廃鉱）";
  startOverlay.style.display = 'none';
  miningArea.style.display = 'block';
  miner.init();
});

btnHireMiner.addEventListener('click', () => {
  if (money < COST_HIRE_MINER) {
    alert("所持金が足りません。");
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

btnNavZukan.addEventListener('click', () => {
  previousScreen = document.querySelector('.screen.active');
  renderZukan();
  showScreen(screenZukan);
});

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
  localStorage.removeItem('rgbMiner_money');
  localStorage.removeItem('rgbMiner_zukan');
  
  money = 15000;
  Object.values(zukanData).forEach(entry => {
    entry.discovered = false;
    entry.maxPrice = 0;
  });
  
  updateMoneyDisplay();
  renderZukan();
  confirmOverlay.style.display = 'none';
});

function renderZukan() {
  const grid = document.getElementById('zukan-grid');
  grid.innerHTML = '';
  
  zukanFocusVisual.className = 'focus-gem empty';
  zukanFocusVisual.style.backgroundColor = '';
  zukanFocusName.textContent = '宝石を選択してください';
  zukanFocusName.style.color = '#fff';
  zukanFocusPrice.textContent = '最高額: --- G';
  zukanFocusPrice.style.color = '#55ff55';
  
  Object.values(zukanData).forEach(entry => {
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
        zukanFocusName.textContent = gem.name;
        zukanFocusName.style.color = '#ffd700';
        zukanFocusPrice.textContent = `最高額: ${entry.maxPrice.toLocaleString()} G`;
      } else {
        zukanFocusVisual.className = 'focus-gem empty';
        zukanFocusVisual.style.backgroundColor = '';
        zukanFocusName.textContent = '？？？';
        zukanFocusName.style.color = '#777';
        zukanFocusPrice.textContent = '最高額: --- G';
      }
    });

    grid.appendChild(slot);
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

        // 💡 記録の判定と保存
        if (!gemResult.isKuzu && gemResult.id) {
          const zEntry = zukanData[gemResult.id];
          
          if (!zEntry.discovered) {
            isNew = true;
          } else if (gemResult.price > zEntry.maxPrice) {
            isHighScore = true;
          }

          zEntry.discovered = true;
          if (gemResult.price > zEntry.maxPrice) {
            zEntry.maxPrice = gemResult.price;
          }
          saveData(); 
        }
      } else {
        // すでに開いている石を再度クリックした時もバッジ判定を再現する（簡易的）
        if (!gemResult.isKuzu && gemResult.id) {
           const zEntry = zukanData[gemResult.id];
           if (gemResult.price >= zEntry.maxPrice && gemResult.price > 0) {
              isHighScore = true; 
           }
        }
      }
      
      focusVisual.style.backgroundColor = `rgb(${gemResult.r}, ${gemResult.g}, ${gemResult.b})`;
      if (!gemResult.isKuzu) {
        focusVisual.className = 'focus-gem';
      } else {
        focusVisual.className = 'focus-gem kuzu-focus';
      }
      
      // 💡 名前の表示（Newバッジ付き）
      let nameHtml = gemResult.name;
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
