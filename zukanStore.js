// 図鑑の記録ロジック（RGB GemStone Museum と同じ方式）
// 記録は「純度が一番高い個体」に紐づく：純度が記録を更新したとき、その個体の
// カラットと透明度もセットで保存される。最高額は Gem Sweeper 独自の記録として併記。

export const RARITY_ORDER = ['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common'];

export function rarityColor(rarity) {
  switch (rarity) {
    case 'Legendary': return '#ffaa00';
    case 'Epic': return '#c688ff';
    case 'Rare': return '#55aaff';
    case 'Uncommon': return '#88ff88';
    default: return '#e0d5c1';
  }
}

export function createZukanEntry() {
  return { discovered: false, maxPrice: 0, maxPurity: 0, bestCarat: 0, bestClarity: '-' };
}

// 鑑定結果を図鑑エントリに記録する。戻り値はバッジ表示用フラグ。
export function recordAppraisal(entry, result) {
  const isNew = !entry.discovered;
  entry.discovered = true;

  if (result.price > entry.maxPrice) {
    entry.maxPrice = result.price;
  }

  const purity = parseFloat(result.purity) || 0;
  let isPurityRecord = false;
  if (purity > entry.maxPurity) {
    entry.maxPurity = purity;
    entry.bestCarat = result.carat;
    entry.bestClarity = result.clarity;
    isPurityRecord = !isNew; // 初発見時は New バッジを優先する
  }

  return { isNew, isPurityRecord };
}

// 旧セーブキー（rgbMiner_zukan）から Gem Sweeper 形式のエントリだけを抜き出す。
// RGB GemStone Museum のエントリは maxPrice を持たないので判別できる。
// あちらのセーブを移行対象にしないための仕分け。
export function pickLegacyZukan(parsed) {
  const out = {};
  if (!parsed || typeof parsed !== 'object') return out;
  for (const key in parsed) {
    const e = parsed[key];
    if (e && typeof e === 'object' && 'maxPrice' in e) {
      out[key] = { discovered: !!e.discovered, maxPrice: e.maxPrice || 0 };
    }
  }
  return out;
}
