// クズ石の単価（2026-12-02: 10 → 30。下振れランの救済が目的で、平均収入への影響は小さい）
const KUZU_BASE_PRICE = 30;

const RARITY_RATE = {
  "Common": 1.0,
  "Uncommon": 1.25,
  "Rare": 1.5,
  "Epic": 2.0,
  "Legendary": 3.0
};

export class Appraiser {
  constructor() {
    this.gemData = [];
    this.threshold = 20; 
  }

  // 読み込みに失敗したら false を返す（呼び出し側がダイアログで知らせる）。
  // 失敗したまま進むと全てクズ石になり図鑑も空になるため、握りつぶさない。
  async loadGemData(jsonPath = 'gem.json') {
    try {
      const response = await fetch(jsonPath);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error('gem data is empty');
      this.gemData = data;
      console.log("宝石マスターデータ読み込み完了");
      return true;
    } catch (e) {
      console.error("宝石マスターデータ読み込み失敗", e);
      this.gemData = [];
      return false;
    }
  }

  // 職人フラグ(isHired)は今後の拡張用に残しつつ、ペナルティ処理のみ撤廃
  appraiseOne(isBotayama = false, isHired = false) {
    const r = Math.floor(Math.random() * 256);
    const g = Math.floor(Math.random() * 256);
    const b = Math.floor(Math.random() * 256);
    const carat = (Math.random() * 4.9 + 0.1).toFixed(2); 
    const clarity = Math.floor(Math.random() * 10) + 1;    

    let matchedGem = null;
    let minDistance = Infinity;

    for (const gem of this.gemData) {
      const diffR = Math.abs(r - gem.r);
      const diffG = Math.abs(g - gem.g);
      const diffB = Math.abs(b - gem.b);

      if (diffR <= this.threshold && diffG <= this.threshold && diffB <= this.threshold) {
        const distance = (diffR * diffR) + (diffG * diffG) + (diffB * diffB);
        if (distance < minDistance) {
          minDistance = distance;
          matchedGem = gem;
        }
      }
    }

    if (isBotayama && matchedGem && matchedGem.rarity !== "Common") {
      matchedGem = null;
    }

    let finalPrice = 0;
    let purityPercent = 0;

    if (matchedGem) {
      const maxDistance = (this.threshold * this.threshold) * 3; 
      purityPercent = 100 - ((minDistance / maxDistance) * 50);

      const base = matchedGem.basePrice;
      const cRate = parseFloat(carat);
      const rRate = RARITY_RATE[matchedGem.rarity] || 1.0;
      const pRate = purityPercent / 100;
      const lRate = 0.5 + (clarity * 0.1); 

      finalPrice = Math.floor(base * cRate * rRate * pRate * lRate);
    } else {
      finalPrice = Math.floor(KUZU_BASE_PRICE * parseFloat(carat) * (0.5 + clarity * 0.1));
    }

    return {
      r, g, b,
      carat,
      clarity,
      purity: purityPercent.toFixed(1),
      price: finalPrice,
      name: matchedGem ? matchedGem.name : 'クズ石',
      isKuzu: !matchedGem,
      id: matchedGem ? matchedGem.id : null,
      rarity: matchedGem ? matchedGem.rarity : null
    };
  }
}
