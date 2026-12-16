"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { cacheGet, cacheSet, fetchJson } from "../../lib/client-data";
import {
  cityOf,
  codeOf,
  facultyOf,
  fmtInt,
  fmtScore,
  guideYearOf,
  historicalQuotaAt,
  languageOf,
  num,
  pick,
  placedAt,
  placementYearOf,
  programOf,
  quotaAt,
  rankAt,
  riskOf,
  scholarshipOf,
  scoreAt,
  scoreTypeOf,
  trendOf,
  uniOf,
  uniTypeOf,
} from "../../lib/program-utils";
import Modal from "../layout/Modal";
import { CheckIcon, PlusIcon, RefreshIcon } from "../ui/Icons";

const riskColor = {
  safe: "var(--success-text)",
  target: "var(--accent-text)",
  reach: "var(--warning-text)",
  unknown: "var(--text-muted)",
};

const trendColor = {
  rising: "var(--success-text)",
  falling: "var(--danger-text)",
  stable: "var(--text-secondary)",
  unknown: "var(--text-muted)",
};

function RankTrendChart({ program, prediction }) {
  const historical = [3, 2, 1, 0]
    .map((offset) => ({
      year: placementYearOf(program, offset),
      rank: rankAt(program, offset),
      predicted: false,
    }))
    .filter((point) => point.rank != null);

  const hasPrediction = prediction?.predictedRank2027 != null;
  const points = hasPrediction
    ? [
        ...historical,
        {
          year: 2027,
          rank: prediction.predictedRank2027,
          min: prediction.confidenceInterval?.min,
          max: prediction.confidenceInterval?.max,
          predicted: true,
        },
      ]
    : historical;

  if (points.length < 2) {
    return (
      <div className="surface-elevated px-4 py-3 text-xs text-[var(--text-muted)]">
        Eğilim grafiği için en az iki yıllık sıralama verisi gereklidir.
      </div>
    );
  }

  const allValues = points.flatMap((point) =>
    [point.rank, point.min, point.max].filter((value) => Number.isFinite(value)),
  );
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const span = Math.max(rawMax - rawMin, rawMax * 0.12, 10);
  const minVal = Math.max(1, rawMin - span * 0.18);
  const maxVal = rawMax + span * 0.18;

  const width = 560;
  const height = 156;
  const pad = { top: 18, right: 28, bottom: 28, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xAt = (index) =>
    points.length === 1
      ? pad.left + plotW / 2
      : pad.left + (index / (points.length - 1)) * plotW;

  // Smaller rank is better, so place smaller ranks higher on the Y axis
  const yAt = (value) =>
    pad.top + ((value - minVal) / Math.max(1, maxVal - minVal)) * plotH;

  const historicalCount = hasPrediction ? points.length - 1 : points.length;
  const historicalPoints = points.slice(0, historicalCount);
  const historicalPath = historicalPoints
    .map((point, index) => `${index === 0 ? "M" : "L"}${xAt(index).toFixed(1)},${yAt(point.rank).toFixed(1)}`)
    .join(" ");
  const baselineY = pad.top + plotH;
  const historicalAreaPath =
    historicalCount > 1
      ? `${historicalPath} L${xAt(historicalCount - 1).toFixed(1)},${baselineY.toFixed(1)} L${xAt(0).toFixed(1)},${baselineY.toFixed(1)} Z`
      : "";

  const predIndex = points.length - 1;
  const prevIndex = predIndex - 1;
  const yTicks = [minVal, (minVal + maxVal) / 2, maxVal];

  return (
    <div className="surface-elevated p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>Sıralama seyri (yukarı = daha seçici)</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-text)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-text)]" />
            Gerçekleşen
          </span>
          {hasPrediction && (
            <span className="inline-flex items-center gap-1.5 text-[var(--amber-text)]">
              <span className="h-2 w-2 rounded-full bg-[var(--amber-text)]" />
              2027 tahmini
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-40 w-full overflow-visible"
        role="img"
        aria-label="Yıllara göre taban başarı sırası grafiği"
      >
        <defs>
          <linearGradient id="rank-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, index) => {
          const y = yAt(tick);
          return (
            <g key={index}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 8}
                y={y + 3}
                textAnchor="end"
                fill="#7c879e"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {fmtInt(Math.round(tick))}
              </text>
            </g>
          );
        })}

        {historicalCount > 1 && (
          <>
            <path d={historicalAreaPath} fill="url(#rank-area-grad)" />
            <path
              d={historicalPath}
              fill="none"
              stroke="#34d399"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {hasPrediction && prevIndex >= 0 && (
          <>
            {points[predIndex].min != null && points[predIndex].max != null && (
              <g>
                <line
                  x1={xAt(predIndex)}
                  x2={xAt(predIndex)}
                  y1={yAt(points[predIndex].min)}
                  y2={yAt(points[predIndex].max)}
                  stroke="rgba(251, 191, 36, 0.45)"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </g>
            )}
            <line
              x1={xAt(prevIndex)}
              y1={yAt(points[prevIndex].rank)}
              x2={xAt(predIndex)}
              y2={yAt(points[predIndex].rank)}
              stroke="#fbbf24"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
          </>
        )}

        {points.map((point, index) => {
          const cx = xAt(index);
          const cy = yAt(point.rank);
          return (
            <g key={point.year}>
              <circle
                cx={cx}
                cy={cy}
                r={point.predicted ? 5 : 4}
                fill={point.predicted ? "#fbbf24" : "#34d399"}
                stroke="#111520"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy - 9}
                textAnchor="middle"
                fill={point.predicted ? "#fbbf24" : "#f4f6fb"}
                fontSize="10"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                {fmtInt(point.rank)}
              </text>
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                fill={point.predicted ? "#fbbf24" : "#b4bdd0"}
                fontSize="10.5"
                fontFamily="var(--font-mono)"
              >
                {point.year}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ProgramDetailModal({ program, onClose, onMessage }) {
  const { profile, preferences, togglePreference } = useApp();
  const [netRows, setNetRows] = useState([]);
  const [netLoading, setNetLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState("");
  const predictionController = useRef(null);
  const currentProgramCode = codeOf(program);

  useEffect(() => () => predictionController.current?.abort(), []);

  const [prevProgramCode, setPrevProgramCode] = useState(currentProgramCode);
  if (currentProgramCode !== prevProgramCode) {
    setPrevProgramCode(currentProgramCode);
    setNetRows([]);
    setPrediction(null);
    setPredictionLoading(false);
    setPredictionError("");
  }

  if (!program) return null;

  const preferred = preferences.some((item) => codeOf(item) === codeOf(program));
  const toggle = () => {
    const result = togglePreference(program);
    if (!result.ok) onMessage({ type: "warn", text: result.message });
  };

  const loadNetRows = async () => {
    setNetLoading(true);
    try {
      const body = {
        filters: {
          kilavuzKodu: codeOf(program),
          puanTuru: scoreTypeOf(program),
          universiteId: Number(pick(program, "universiteId", "universite_id")) || null,
          birimGrupId: Number(pick(program, "birimGrupId", "birim_grup_id")) || null,
          birimTuruId: Number(pick(program, "birimTuruId", "birim_turu_id")) || null,
        },
        page: 0,
        size: 20,
      };
      const key = `netler:${JSON.stringify(body)}`;
      const cached = netRows.length ? null : await cacheGet(key);
      const data =
        cached?.data ||
        (await fetchJson("/api/data/netler", {
          method: "POST",
          body: JSON.stringify(body),
        }));
      if (!cached?.data) await cacheSet(key, data);
      setNetRows(Array.isArray(data.content) ? data.content : []);
    } catch (error) {
      onMessage({ type: "error", text: `Net verileri alınamadı: ${error.message}` });
    } finally {
      setNetLoading(false);
    }
  };

  const loadPrediction = async () => {
    predictionController.current?.abort();
    const controller = new AbortController();
    predictionController.current = controller;
    setPredictionLoading(true);
    setPrediction(null);
    setPredictionError("");
    try {
      const result = await fetchJson("/api/predictions/2027", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          kilavuzKodu: codeOf(program),
          program,
        }),
      });
      if (predictionController.current === controller) setPrediction(result);
    } catch (error) {
      if (!controller.signal.aborted && predictionController.current === controller) {
        setPredictionError(`Tahmin hesaplanamadı: ${error.message}`);
      }
    } finally {
      if (predictionController.current === controller) {
        predictionController.current = null;
        setPredictionLoading(false);
      }
    }
  };

  const risk = riskOf(program, profile);
  const trend = trendOf(program);
  const predictionToneColor = prediction?.trendStatus?.startsWith("Düşüşte")
    ? "var(--danger-text)"
    : prediction?.trendStatus?.startsWith("Stabil")
      ? "var(--text-secondary)"
      : "var(--success-text)";

  return (
    <Modal
      open
      onClose={onClose}
      title={programOf(program)}
      subtitle={`${uniOf(program)} · ${cityOf(program)}`}
      wide
    >
      {/* Top summary & action */}
      <div className="surface-elevated mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono-num rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]">
            {codeOf(program)}
          </span>
          <span className={`score-badge score-${scoreTypeOf(program)} px-2 py-0.5`}>
            {scoreTypeOf(program)}
          </span>
          <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]">
            {uniTypeOf(program) === "DEVLET"
              ? "Devlet"
              : uniTypeOf(program) === "VAKIF"
                ? "Vakıf"
                : uniTypeOf(program)}
          </span>
          <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]">
            {languageOf(program)}
          </span>
          {scholarshipOf(program) !== "—" && (
            <span className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]">
              {scholarshipOf(program)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-1.5 py-0.5 font-medium text-[var(--text-primary)]">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: riskColor[risk.key] || riskColor.unknown }}
            />
            {risk.label}
          </span>
          <span
            className="font-mono-num px-1 py-0.5"
            style={{ color: trendColor[trend.key] || trendColor.unknown }}
          >
            {trend.label}
          </span>
        </div>

        <button
          type="button"
          className={preferred ? "btn-danger shrink-0" : "btn-primary shrink-0"}
          onClick={toggle}
        >
          {preferred ? (
            <>
              <CheckIcon size={15} />
              <span>Listeden çıkar</span>
            </>
          ) : (
            <>
              <PlusIcon size={15} />
              <span>Tercihime ekle</span>
            </>
          )}
        </button>
      </div>

      {/* Key figures */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: `${placementYearOf(program)} sırası`,
            value: fmtInt(rankAt(program)),
            accent: true,
          },
          {
            label: `${placementYearOf(program)} taban puan`,
            value: fmtScore(scoreAt(program)),
          },
          {
            label: `${guideYearOf(program)} kontenjanı`,
            value: fmtInt(quotaAt(program)),
          },
          {
            label: "Sıralama barajı",
            value: fmtInt(num(pick(program, "minBasariSirasi", "min_basari_sirasi"))),
          },
        ].map(({ label, value, accent }) => (
          <div className="surface-elevated p-4" key={label}>
            <span className="block text-xs text-[var(--text-muted)]">{label}</span>
            <strong
              className={`font-display font-mono-num mt-1.5 block text-2xl font-bold leading-none ${
                accent ? "text-[var(--accent-text)]" : "text-[var(--text-primary)]"
              }`}
            >
              {value}
            </strong>
          </div>
        ))}
      </div>

      {/* Moment 1: Rank trend chart + 2027 forecast */}
      <section className="mb-6 rounded-[var(--radius-lg)] border border-[var(--amber-border)] bg-[var(--bg-base)] p-4">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--amber-text)]">
              YKS Kahini · 2027 sıralama tahmini
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              2023–2026 YÖK verileri, kontenjan değişimi, yığılma direnci ve bölüm talebiyle hesaplanır.
            </p>
          </div>
          <button
            type="button"
            onClick={loadPrediction}
            disabled={predictionLoading}
            aria-controls="prediction-2027-result"
            className="btn-secondary shrink-0"
          >
            <RefreshIcon size={14} className={predictionLoading ? "animate-spin" : ""} />
            <span>
              {predictionLoading
                ? "Hesaplanıyor…"
                : prediction
                  ? "Tahmini yenile"
                  : "2027 Sıralama Tahmini"}
            </span>
          </button>
        </div>

        <RankTrendChart program={program} prediction={prediction} />

        <div id="prediction-2027-result" aria-live="polite" aria-busy={predictionLoading}>
          {predictionError && (
            <p
              role="alert"
              className="mt-3 rounded-[var(--radius-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]"
            >
              {predictionError}
            </p>
          )}

          {prediction && (
            <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
              <div className="grid grid-cols-2 gap-2">
                <div className="surface-elevated col-span-2 border-[var(--amber-border)] p-3 text-center">
                  <span className="block text-xs text-[var(--text-muted)]">
                    2027 tahmini taban sırası
                  </span>
                  <strong className="font-display font-mono-num mt-1 block text-2xl font-bold text-[var(--amber-text)]">
                    {fmtInt(prediction.predictedRank2027)}
                  </strong>
                </div>
                <div className="surface-elevated p-2.5 text-center">
                  <span className="block text-xs text-[var(--text-muted)]">Alt sınır</span>
                  <strong className="font-mono-num mt-0.5 block text-sm font-medium text-[var(--text-secondary)]">
                    {fmtInt(prediction.confidenceInterval?.min)}
                  </strong>
                </div>
                <div className="surface-elevated p-2.5 text-center">
                  <span className="block text-xs text-[var(--text-muted)]">Üst sınır</span>
                  <strong className="font-mono-num mt-0.5 block text-sm font-medium text-[var(--text-secondary)]">
                    {fmtInt(prediction.confidenceInterval?.max)}
                  </strong>
                </div>
              </div>

              <div className="surface-elevated p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: predictionToneColor }}
                  />
                  <span>{prediction.trendStatus}</span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {prediction.analysisReasoning}
                </p>
                <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                  Güven aralığı veri kapsamasına ve yıllık oynaklığa göre genişler. Sonuç istatistiksel karar desteğidir.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Placements table & details */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="min-w-0">
          <h3 className="mb-2.5 text-xs font-medium text-[var(--text-secondary)]">
            Tamamlanmış yerleştirmeler
          </h3>
          <div className="surface-elevated overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Yıl</th>
                  <th className="text-right">Başarı sırası</th>
                  <th className="text-right">Taban puan</th>
                  <th className="text-right">Kont.</th>
                  <th className="text-right">Yerleşen</th>
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3].map((offset) => (
                  <tr key={offset}>
                    <td className="font-mono-num font-medium text-[var(--text-primary)]">
                      {placementYearOf(program, offset)}
                    </td>
                    <td className="font-mono-num text-right font-medium text-[var(--accent-text)]">
                      {fmtInt(rankAt(program, offset))}
                    </td>
                    <td className="font-mono-num text-right text-[var(--text-secondary)]">
                      {fmtScore(scoreAt(program, offset))}
                    </td>
                    <td className="font-mono-num text-right text-[var(--text-muted)]">
                      {fmtInt(historicalQuotaAt(program, offset))}
                    </td>
                    <td className="font-mono-num text-right text-[var(--text-muted)]">
                      {fmtInt(placedAt(program, offset))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="min-w-0">
          <h3 className="mb-2.5 text-xs font-medium text-[var(--text-secondary)]">
            Program bilgileri
          </h3>
          <div className="surface-elevated divide-y divide-[var(--border-subtle)]">
            {[
              ["ÖSYM kodu", codeOf(program), true],
              ["Fakülte / birim", facultyOf(program), false],
              [
                "Üniversite türü",
                uniTypeOf(program) === "DEVLET"
                  ? "Devlet"
                  : uniTypeOf(program) === "VAKIF"
                    ? "Vakıf"
                    : uniTypeOf(program),
                false,
              ],
              [
                "Şehir / ilçe",
                `${cityOf(program)} / ${pick(program, "ilceAdi", "ilce_adi") || "—"}`,
                false,
              ],
              ["Öğrenim dili", languageOf(program), false],
              ["Öğretim türü", pick(program, "ogrenimTuruAdi", "ogrenim_turu_adi") || "—", false],
              ["Burs / ücret", scholarshipOf(program), false],
              [
                "Süre",
                pick(program, "ogrenimSuresi", "ogrenim_suresi")
                  ? `${pick(program, "ogrenimSuresi", "ogrenim_suresi")} yıl`
                  : "—",
                false,
              ],
              ["Akreditasyon", pick(program, "akreditasyonAck", "akreditasyon") || "—", false],
              [
                "Prof. / Doç. / Dr.",
                `${pick(program, "prof") ?? "—"} / ${pick(program, "doc") ?? "—"} / ${pick(program, "dou") ?? "—"}`,
                true,
              ],
            ].map(([label, value, mono]) => (
              <div key={label} className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs">
                <span className="text-[var(--text-muted)]">{label}</span>
                <span
                  className={`text-right font-medium text-[var(--text-primary)] ${
                    mono ? "font-mono-num" : ""
                  }`}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Special conditions */}
      {Array.isArray(program.kosulList) && program.kosulList.length > 0 && (
        <section className="surface-elevated mt-5 p-4">
          <h3 className="mb-3 text-xs font-medium text-[var(--text-secondary)]">
            Özel koşullar ve açıklamalar
          </h3>
          <div className="flex flex-col gap-2">
            {program.kosulList.map((condition, index) => (
              <details
                key={`${Object.keys(condition)[0]}-${index}`}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
              >
                <summary className="cursor-pointer font-medium text-[var(--accent-text)]">
                  Koşul {Object.keys(condition)[0]}
                </summary>
                <p className="mt-2 border-l-2 border-[var(--accent-border)] pl-3 leading-relaxed text-[var(--text-secondary)]">
                  {Object.values(condition)[0]}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Net averages */}
      <section className="surface-elevated mt-5 p-4">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-xs font-medium text-[var(--text-secondary)]">
              Son yerleşen adayın net ortalamaları
            </h3>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">YÖK Atlas canlı verisi</p>
          </div>
          <button
            type="button"
            className="btn-secondary shrink-0"
            disabled={netLoading}
            onClick={loadNetRows}
          >
            {netLoading ? "Yükleniyor…" : netRows.length ? "Yenile" : "Netleri göster"}
          </button>
        </div>

        {netRows.length > 0 && (
          <div className="flex flex-col gap-3">
            {netRows.map((row, index) => (
              <article
                key={`${pick(row, "yil")}-${index}`}
                className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
              >
                <header className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                  <strong className="font-mono-num text-xs font-semibold text-[var(--accent-text)]">
                    {pick(row, "yil") || "—"} yılı netleri
                  </strong>
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    Taban:{" "}
                    <strong className="font-medium text-[var(--text-primary)]">
                      {fmtScore(num(pick(row, "tabanPuan", "taban_puan")))}
                    </strong>{" "}
                    · OBP:{" "}
                    <strong className="font-medium text-[var(--text-primary)]">
                      {fmtScore(num(pick(row, "obp")))}
                    </strong>
                  </span>
                </header>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["TYT Türkçe", "tytTrkNet", "tyt_trk_net"],
                    ["TYT Sosyal", "tytSosNet", "tyt_sos_net"],
                    ["TYT Matematik", "tytMatNet", "tyt_mat_net"],
                    ["TYT Fen", "tytFenNet", "tyt_fen_net"],
                    ["AYT Matematik", "aytMatNet", "ayt_mat_net"],
                    ["AYT Fizik", "aytFizNet", "ayt_fiz_net"],
                    ["AYT Kimya", "aytKimNet", "ayt_kim_net"],
                    ["AYT Biyoloji", "aytBioNet", "ayt_bio_net"],
                    ["AYT Edebiyat", "aytTdeNet", "ayt_tde_net"],
                    ["YDT Yabancı Dil", "ydtYdilNet", "ydt_ydil_net"],
                  ].map(([label, k1, k2]) => {
                    const value = num(pick(row, k1, k2));
                    if (value == null) return null;
                    return (
                      <div
                        key={label}
                        className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2"
                      >
                        <span className="text-xs text-[var(--text-muted)]">{label}</span>
                        <strong className="font-mono-num text-sm font-semibold text-[var(--text-primary)]">
                          {value.toFixed(2)}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--text-muted)]">
        Uygunluk etiketleri adayın kendi sıralaması ile son yıl taban sırasının karşılaştırılmasıyla hesaplanır.
      </p>
    </Modal>
  );
}
