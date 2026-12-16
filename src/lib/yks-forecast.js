import {
  guideYearOf,
  historicalQuotaAt,
  num,
  pick,
  placedAt,
  rankAt,
  scoreTypeOf,
} from "./program-utils.js";

const FORECAST_YEAR = 2027;
const HISTORY_YEARS = [2023, 2024, 2025, 2026];
const PREFERENCE_COUNT_KEYS = [
  "toplamdaTercihEdenAdaySayisi",
  "toplamTercihEdenAdaySayisi",
  "tercihEdenAdaySayisi",
  "toplamTercihSayisi",
  "tercihSayisi",
];
const PREFERENCE_RATIO_KEYS = [
  "birKontenjanaTalipOlanAdaySayisi",
  "kontenjanBasinaTercihEden",
  "tercihEdilmeYogunlugu",
  "preferenceIntensity",
];

const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const positive = (value) => {
  const parsed = num(value);
  return parsed !== null && parsed > 0 && parsed <= 50_000_000 ? parsed : null;
};

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((left, right) => left - right);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function valueForYear(program, year, reader, explicitPrefixes = []) {
  for (const prefix of explicitPrefixes) {
    const direct = positive(pick(program, `${prefix}${year}`, `${prefix}_${year}`));
    if (direct !== null) return direct;
  }

  const offset = guideYearOf(program) - year;
  return offset >= 0 && offset <= 6 ? positive(reader(program, offset)) : null;
}

export function historicalRanks(program) {
  return Object.fromEntries(
    HISTORY_YEARS.map((year) => [
      year,
      valueForYear(program, year, rankAt, ["basariSirasi", "basari_sirasi", "rank"]),
    ]),
  );
}

export function historicalQuotas(program) {
  return Object.fromEntries(
    HISTORY_YEARS.map((year) => [
      year,
      valueForYear(program, year, historicalQuotaAt, ["kontenjan", "quota"]),
    ]),
  );
}

function historicalPlaced(program) {
  return Object.fromEntries(
    HISTORY_YEARS.map((year) => [
      year,
      valueForYear(program, year, placedAt, ["yerlesen", "yerlesenSayisi", "placed"]),
    ]),
  );
}

function momentumOf(ranks, weights) {
  const available = HISTORY_YEARS
    .map((year) => ({ year, rank: ranks[year] }))
    .filter((item) => item.rank !== null);
  const changes = [];

  for (let index = 1; index < available.length; index += 1) {
    const older = available[index - 1];
    const newer = available[index];
    const elapsedYears = newer.year - older.year;
    const annualChange = (older.rank - newer.rank) / elapsedYears;
    const boundedChange = clamp(annualChange, -older.rank * 0.4, older.rank * 0.4);
    changes.push({
      change: boundedChange,
      weight: Number(weights[String(newer.year)]) || 0.1,
    });
  }

  const totalWeight = changes.reduce((total, item) => total + item.weight, 0);
  const weighted = totalWeight
    ? changes.reduce((total, item) => total + item.change * item.weight, 0) / totalWeight
    : 0;
  return { weighted, changes: changes.map((item) => item.change) };
}

function resistanceFor(rank) {
  if (rank <= 10_000) return 0.35;
  if (rank <= 30_000) return 0.45;
  if (rank <= 50_000) return 0.55;
  if (rank <= 100_000) return 0.75;
  if (rank <= 150_000) return 0.9;
  return 1;
}

function quotaShock(latestRank, quotas) {
  const quotaPrev = quotas[2025];
  const quotaLatest = quotas[2026];
  if (!quotaPrev || !quotaLatest) return { ratio: null, adjustment: 0 };

  const ratio = (quotaLatest - quotaPrev) / quotaPrev;
  if (ratio > 0.1) {
    return {
      ratio,
      adjustment: latestRank * Math.min(0.15, 0.01 + (ratio - 0.1) * 0.3),
    };
  }
  if (ratio < 0) {
    return { ratio, adjustment: latestRank * Math.max(-0.12, ratio * 0.25) };
  }
  return { ratio, adjustment: 0 };
}

function popularityOf(program, peers, config) {
  const supplied = positive(
    pick(program, "sektorelPopulariteEndeksi", "populariteEndeksi", "sectorPopularityIndex"),
  );
  if (supplied !== null) {
    const index = clamp(supplied, config.fallingIndex, config.risingIndex);
    return { index, peerCount: 0, source: "supplied" };
  }

  const movements = (Array.isArray(peers) ? peers : [])
    .map((peer) => {
      const ranks = historicalRanks(peer);
      return ranks[2025] && ranks[2026]
        ? clamp((ranks[2025] - ranks[2026]) / ranks[2025], -0.5, 0.5)
        : null;
    })
    .filter((value) => value !== null);
  let movement = median(movements);
  let source = "peer-group";

  if (movements.length < config.minimumPeerCount) {
    movement = 0;
    source = "insufficient-peer-data";
  }

  const index = movement >= config.risingThreshold
    ? config.risingIndex
    : movement <= config.fallingThreshold
      ? config.fallingIndex
      : config.stableIndex;
  return { index, peerCount: movements.length, source };
}

function preferenceIntensityOf(program, quotas, placed, config) {
  const suppliedRatio = positive(pick(program, ...PREFERENCE_RATIO_KEYS));
  if (suppliedRatio !== null) {
    return { ratio: suppliedRatio, source: "official", estimated: false };
  }

  const preferenceCount = positive(pick(program, ...PREFERENCE_COUNT_KEYS));
  if (preferenceCount !== null && quotas[2026]) {
    return { ratio: preferenceCount / quotas[2026], source: "official", estimated: false };
  }

  const hasFillData = Boolean(quotas[2026] && placed[2026]);
  const fillRate = hasFillData ? clamp(placed[2026] / quotas[2026], 0, 1.1) : 0.9;
  const estimatedSignal = hasFillData ? clamp((fillRate - 0.9) * 5, -1, 1) : 0;
  const ratio = config.referenceCandidatesPerSeat
    * Math.pow(config.highLowRatio, estimatedSignal);
  return { ratio, source: "occupancy-trend-proxy", estimated: true };
}

function intensitySignal(intensity, config) {
  const reference = config.referenceCandidatesPerSeat;
  const spread = Math.log(config.highLowRatio);
  return clamp(Math.log(intensity.ratio / reference) / spread, -1, 1);
}

function examFactorFor(scoreType, config) {
  const target = config.years[String(FORECAST_YEAR)]?.factorByScoreType || {};
  const raw = positive(target[scoreType]) || positive(target.TYT) || 0.98;
  const historical = HISTORY_YEARS
    .map((year) => positive(config.years[String(year)]?.factorByScoreType?.[scoreType]))
    .filter((factor) => factor !== null);
  const baseline = historical.length
    ? historical.reduce((total, factor) => total + factor, 0) / historical.length
    : 1;
  const elasticity = clamp(Number(config.rankElasticity) || 0.25, 0, 1);
  return { raw, applied: 1 + (raw / baseline - 1) * elasticity, elasticity };
}

function fallbackRank(program, peers, scoreType, config) {
  const peerRanks = (Array.isArray(peers) ? peers : [])
    .map((peer) => historicalRanks(peer)[2026])
    .filter((rank) => rank !== null);
  return median(peerRanks)
    || positive(pick(program, "minBasariSirasi", "min_basari_sirasi"))
    || positive(config[scoreType])
    || positive(config.TYT)
    || 500_000;
}

function roundingStep(rank) {
  if (rank <= 100) return 1;
  if (rank <= 1_000) return 5;
  if (rank <= 10_000) return 10;
  if (rank <= 100_000) return 100;
  return 500;
}

const roundRank = (rank, step = roundingStep(rank)) => Math.max(1, Math.round(rank / step) * step);

function confidenceMargin({
  predicted,
  latestRank,
  rankCount,
  quotaCount,
  changes,
  intensity,
  popularity,
}) {
  const baseRate = latestRank <= 1_000
    ? 0.12
    : latestRank <= 10_000
      ? 0.085
      : latestRank <= 50_000
        ? 0.07
        : latestRank <= 150_000
          ? 0.075
          : 0.09;
  const coveragePenalty = 1
    + Math.max(0, 4 - rankCount) * 0.18
    + (quotaCount < 2 ? 0.12 : 0)
    + (intensity.estimated ? 0.12 : 0)
    + (popularity.source !== "supplied" && popularity.peerCount < 5 ? 0.1 : 0);
  const center = changes.length ? changes.reduce((total, value) => total + value, 0) / changes.length : 0;
  const volatility = changes.length > 1
    ? Math.sqrt(changes.reduce((total, value) => total + Math.pow(value - center, 2), 0) / changes.length)
    : 0;
  const minimum = latestRank <= 100
    ? 8
    : latestRank <= 1_000
      ? 35
      : latestRank <= 10_000
        ? 180
        : latestRank <= 50_000
          ? 700
          : latestRank <= 150_000
            ? 1_800
            : 5_000;
  return Math.max(minimum, predicted * baseRate * coveragePenalty, volatility * 1.1);
}

function trendStatus(latestRank, predictedRank) {
  const improvement = (latestRank - predictedRank) / latestRank;
  if (improvement > 0.02) return "Yükselişte (Sıralama İyileşiyor)";
  if (improvement < -0.02) return "Düşüşte (Sıralama Geriliyor)";
  return "Stabil (Sıralama Korunuyor)";
}

function percentText(value) {
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(Math.abs(value) * 100);
}

function reasoningOf({
  rankCount,
  transitionCount,
  fallbackUsed,
  fallbackRecord,
  momentum,
  resistance,
  quota,
  popularity,
  intensity,
  examFactor,
}) {
  const direction = momentum > 0
    ? `${Math.round(Math.abs(momentum)).toLocaleString("tr-TR")} sıra/yıl iyileşme`
    : momentum < 0
      ? `${Math.round(Math.abs(momentum)).toLocaleString("tr-TR")} sıra/yıl gerileme`
      : "yatay seyir";
  const quotaText = quota.ratio === null
    ? "kontenjan etkisi nötr"
    : quota.ratio > 0
      ? `kontenjanda %${percentText(quota.ratio)} artış`
      : quota.ratio < 0
        ? `kontenjanda %${percentText(quota.ratio)} azalış`
        : "kontenjan değişimi yok";
  const popularityText = popularity.index > 1
    ? "yükselen"
    : popularity.index < 1
      ? "düşen"
      : "stabil";
  const popularityBasis = popularity.source === "supplied"
    ? `verilen ${popularityText} bölüm popülaritesi`
    : popularity.source === "peer-group"
      ? `aynı bölüm emsallerinden türetilen ${popularityText} popülarite`
      : "yeterli bölüm emsali olmadığından nötr popülarite";
  const intensityText = intensity.estimated
    ? "doluluktan türetilen tercih yoğunluğu"
    : `kontenjan başına ${intensity.ratio.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} adaylık tercih yoğunluğu`;
  const firstSentence = fallbackUsed
    ? `Geçmiş taban sırası bulunmadığından bölüm emsali veya puan türü yedeği başlangıç kabul edildi; ivme nötr tutulup iyileştirici etkiler %${Math.round(resistance * 100)} oranında modele taşındı.`
    : transitionCount === 0
      ? `Tek yıllık taban sırası başlangıç kabul edildi; yıllık ivme nötr tutulup iyileştirici etkiler %${Math.round(resistance * 100)} oranında modele taşındı.`
      : `${rankCount} yıllık sıralamanın ${transitionCount === 3 ? "%10/%30/%60" : "mevcut geçişlere göre yeniden normalize edilen"} yakınlık ağırlıklı ivmesi ${direction} gösterdi; yığılma direnci iyileştirici etkileri %${Math.round(resistance * 100)} oranında modele taşıdı.`;
  const sourceSentence = fallbackRecord
    ? " Canlı sorgu kullanılamadığı için hesaplama ekranda bulunan son YÖK kaydıyla tamamlandı."
    : "";

  return `${firstSentence} 2026-2025 için ${quotaText}, ${popularityBasis}, ${intensityText} ve ÖSYM yıllık ortalamalarıyla kalibre edilen ${examFactor.toLocaleString("tr-TR")} sınav varsayımı düşük sıra esnekliğiyle birlikte uygulandı.${sourceSentence}`;
}

const dampImprovement = (adjustment, resistance) => adjustment < 0
  ? adjustment * resistance
  : adjustment;

export function forecastRank2027(program, peers = [], factors) {
  const ranks = historicalRanks(program);
  const quotas = historicalQuotas(program);
  const placed = historicalPlaced(program);
  const scoreType = scoreTypeOf(program);
  const availableRanks = HISTORY_YEARS
    .map((year) => ({ year, rank: ranks[year] }))
    .filter((item) => item.rank !== null);
  const latest = availableRanks.at(-1);
  const latestRank = latest?.rank
    || fallbackRank(program, peers, scoreType, factors.fallbackRankByScoreType);
  const fallbackUsed = !latest;
  const latestYear = latest?.year || 2026;
  const momentum = momentumOf(ranks, factors.momentumWeights);
  const resistance = resistanceFor(latestRank);
  const horizon = Math.max(1, FORECAST_YEAR - latestYear);
  const quota = quotaShock(latestRank, quotas);
  const popularity = popularityOf(program, peers, factors.popularity);
  const intensity = preferenceIntensityOf(program, quotas, placed, factors.preferenceIntensity);
  const preferenceSignal = intensitySignal(intensity, factors.preferenceIntensity);
  const popularitySignal = (popularity.index - 1) / 0.2;
  const examFactor = examFactorFor(scoreType, factors.examDifficulty);

  const momentumAdjustment = dampImprovement(
    -momentum.weighted * horizon,
    resistance,
  );
  const popularityAdjustment = dampImprovement(
    -latestRank * popularitySignal * 0.025,
    resistance,
  );
  const preferenceAdjustment = dampImprovement(
    -latestRank * preferenceSignal * 0.03,
    resistance,
  );
  const quotaAdjustment = dampImprovement(quota.adjustment, resistance);
  const beforeDifficulty = Math.max(
    1,
    latestRank + momentumAdjustment + quotaAdjustment + popularityAdjustment + preferenceAdjustment,
  );
  const difficultyAdjustment = dampImprovement(
    beforeDifficulty * (examFactor.applied - 1),
    resistance,
  );
  const predictedRaw = Math.max(1, beforeDifficulty + difficultyAdjustment);
  const predictedRank2027 = roundRank(predictedRaw);
  const rankCount = availableRanks.length;
  const quotaCount = [quotas[2025], quotas[2026]].filter(Boolean).length;
  const margin = confidenceMargin({
    predicted: predictedRaw,
    latestRank,
    rankCount,
    quotaCount,
    changes: momentum.changes,
    intensity,
    popularity,
  });
  const step = roundingStep(predictedRank2027);

  return {
    predictedRank2027,
    confidenceInterval: {
      min: roundRank(Math.max(1, predictedRaw - margin), step),
      max: roundRank(predictedRaw + margin, step),
    },
    trendStatus: trendStatus(latestRank, predictedRank2027),
    analysisReasoning: reasoningOf({
      rankCount,
      transitionCount: momentum.changes.length,
      fallbackUsed,
      fallbackRecord: pick(program, "_forecastDataSource") === "displayed-yok-record",
      momentum: momentum.weighted,
      resistance,
      quota,
      popularity,
      intensity,
      examFactor: examFactor.raw,
    }),
  };
}
