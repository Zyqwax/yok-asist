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

/* ── Tone helpers ─────────────────────────────────────────────────────── */
const toneStyle = {
  reach:   { borderColor: "var(--warning-border)", background: "var(--warning-bg)", color: "var(--warning-text)" },
  down:    { borderColor: "var(--danger-border)",  background: "var(--danger-bg)",  color: "var(--danger-text)" },
  target:  { borderColor: "var(--info-border)",    background: "var(--info-bg)",    color: "var(--info-text)" },
  flat:    { borderColor: "var(--info-border)",    background: "var(--info-bg)",    color: "var(--info-text)" },
  unknown: { borderColor: "var(--border-soft)",    background: "var(--bg-elevated)", color: "var(--text-muted)" },
  safe:    { borderColor: "var(--success-border)", background: "var(--success-bg)", color: "var(--success-text)" },
  up:      { borderColor: "var(--success-border)", background: "var(--success-bg)", color: "var(--success-text)" },
};

function Badge({ label }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: "var(--radius-sm)",
        border: "1px solid var(--info-border)",
        background: "var(--info-bg)",
        padding: "0.2rem 0.625rem",
        fontSize: "0.6875rem",
        fontWeight: 700,
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        color: "var(--info-text)",
      }}
    >
      {label}
    </span>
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
      const data = cached?.data || (await fetchJson("/api/data/netler", { method: "POST", body: JSON.stringify(body) }));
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
      const result = await fetchJson("/api/predictions/2026", {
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
  const predictionToneClass = prediction?.trendStatus?.startsWith("Düşüşte")
    ? "border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]"
    : prediction?.trendStatus?.startsWith("Stabil")
      ? "border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]"
      : "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-text)]";

  return (
    <Modal open onClose={onClose} title={programOf(program)} subtitle={`${uniOf(program)} · ${cityOf(program)}`} wide>

      {/* Top banner */}
      <div
        style={{
          marginBottom: "1.5rem",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: "1rem",
        }}
        className="sm:flex-row sm:items-center"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          <Badge label={scoreTypeOf(program)} />
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              borderRadius: "var(--radius-sm)",
              border: "1px solid",
              padding: "0.2rem 0.625rem",
              fontSize: "0.6875rem",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              ...(toneStyle[risk.key] || toneStyle.unknown),
            }}
          >
            {risk.label}
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              borderRadius: "var(--radius-sm)",
              border: "1px solid",
              padding: "0.2rem 0.625rem",
              fontSize: "0.6875rem",
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
              ...(toneStyle[trend.key] || toneStyle.unknown),
            }}
          >
            {trend.label}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", flexShrink: 0 }}>
          <button
            type="button"
            onClick={toggle}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.375rem",
              padding: "0.5rem 1rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid",
              fontSize: "0.8125rem",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
              ...(preferred
                ? { borderColor: "var(--danger-border)", background: "var(--danger-bg)", color: "var(--danger-text)" }
                : { borderColor: "var(--info-border)", background: "var(--info-bg)", color: "var(--info-text)" }),
            }}
          >
            {preferred ? "Listeden Çıkar" : "+ Tercihlerime Ekle"}
          </button>
          <a
            href={`https://yokatlas.yok.gov.tr/${String(pick(program, "birimTuruAdi", "birim_turu_adi") || "").includes("ONL") ? "onlisans" : "lisans"}.php?y=${encodeURIComponent(codeOf(program))}`}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.375rem",
              padding: "0.5rem 0.875rem",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border-soft)",
              background: "var(--bg-elevated)",
              fontSize: "0.8125rem",
              fontWeight: 500,
              color: "var(--text-secondary)",
              textDecoration: "none",
              transition: "all 0.15s ease",
            }}
          >
            YÖK Atlas ↗
          </a>
        </div>
      </div>

      {/* Metric cards */}
      <div
        style={{ marginBottom: "1.75rem", display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.875rem" }}
        className="sm:grid-cols-4"
      >
        {[
          { label: `${placementYearOf(program)} Sırası`, value: fmtInt(rankAt(program)), color: "var(--primary-300)" },
          { label: `${placementYearOf(program)} Taban Puan`, value: fmtScore(scoreAt(program)), color: "var(--text-primary)" },
          { label: `${guideYearOf(program)} Kontenjanı`, value: fmtInt(quotaAt(program)), color: "var(--text-primary)" },
          { label: "Sıralama Barajı", value: fmtInt(num(pick(program, "minBasariSirasi", "min_basari_sirasi"))), color: "var(--text-secondary)" },
        ].map(({ label, value, color }) => (
          <div className="metric-card" key={label}>
            <span className="metric-label">{label}</span>
            <strong className="metric-value" style={{ color }}>{value}</strong>
          </div>
        ))}
      </div>

      {/* 2026 forecast */}
      <section className="mb-7 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--info-border)] bg-[var(--info-bg)]">
        <div className="flex flex-col gap-3 border-b border-[var(--info-border)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xs font-bold tracking-[0.05em] text-[var(--info-text)] uppercase">
              YKS Kahini
            </h3>
            <p className="mt-1 text-[0.6875rem] leading-5 text-[var(--text-secondary)]">
              2022–2025 YÖK verileri, kontenjan şoku, yığılma direnci ve bölüm talebiyle hesaplanır.
            </p>
          </div>
          <button
            type="button"
            onClick={loadPrediction}
            disabled={predictionLoading}
            aria-controls="prediction-2026-result"
            className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--info-border)] bg-[var(--bg-elevated)] px-4 text-xs font-bold text-[var(--info-text)] transition hover:border-[var(--primary-300)] disabled:cursor-wait disabled:opacity-60"
          >
            {predictionLoading
              ? "Veriler çekiliyor…"
              : prediction
                ? "Tahmini Yenile"
                : "2026 Sıralama Tahmini"}
          </button>
        </div>

        {predictionLoading && (
          <p role="status" className="px-4 py-3 text-xs text-[var(--text-secondary)]">
            Güncel YÖK verileri ve bölüm eğilimi analiz ediliyor…
          </p>
        )}

        <div id="prediction-2026-result" aria-live="polite" aria-busy={predictionLoading}>
          {predictionError && (
            <p role="alert" className="m-3 rounded-[var(--radius-md)] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
              {predictionError}
            </p>
          )}

          {prediction && (
            <div className="grid gap-3 p-4 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-center">
                  <span className="block text-[0.6875rem] font-semibold tracking-[0.06em] text-[var(--text-secondary)] uppercase">
                    2026 Tahmini Taban Sırası
                  </span>
                  <strong className="mt-1 block text-2xl font-bold text-[var(--primary-300)]">
                    {fmtInt(prediction.predictedRank2026)}
                  </strong>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-center">
                  <span className="block text-[0.6875rem] text-[var(--text-secondary)]">Alt sınır</span>
                  <strong className="text-sm text-[var(--text-secondary)]">
                    {fmtInt(prediction.confidenceInterval?.min)}
                  </strong>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-center">
                  <span className="block text-[0.6875rem] text-[var(--text-secondary)]">Üst sınır</span>
                  <strong className="text-sm text-[var(--text-secondary)]">
                    {fmtInt(prediction.confidenceInterval?.max)}
                  </strong>
                </div>
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
                <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.6875rem] font-bold ${predictionToneClass}`}>
                  {prediction.trendStatus}
                </span>
                <p className="mt-3 text-xs leading-6 text-[var(--text-secondary)]">
                  {prediction.analysisReasoning}
                </p>
                <p className="mt-2 text-[0.6875rem] leading-4 text-[var(--text-secondary)]">
                  Güven aralığı veri kapsaması ve yıllık oynaklığa göre genişler. Sonuç istatistiksel karar desteğidir.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Details grid */}
      <div style={{ display: "grid", gap: "1.5rem" }} className="lg:grid-cols-2">
        {/* Placements table */}
        <section>
          <h3
            style={{
              marginBottom: "0.625rem",
              fontSize: "0.6875rem",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
            }}
          >
            Tamamlanmış Yerleştirmeler
          </h3>
          <div
            style={{
              overflow: "auto",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-elevated)",
            }}
          >
            <table className="data-table" style={{ textAlign: "center" }}>
              <thead>
                <tr>
                  <th>Yıl</th>
                  <th>Başarı Sırası</th>
                  <th>Taban Puan</th>
                  <th>Kontenjan</th>
                  <th>Yerleşen</th>
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3].map((offset) => (
                  <tr key={offset}>
                    <td style={{ color: "var(--text-secondary)", fontWeight: 500 }}>{placementYearOf(program, offset)}</td>
                    <td style={{ color: "var(--primary-300)", fontWeight: 600 }}>{fmtInt(rankAt(program, offset))}</td>
                    <td style={{ color: "var(--text-secondary)" }}>{fmtScore(scoreAt(program, offset))}</td>
                    <td style={{ color: "var(--text-muted)" }}>{fmtInt(historicalQuotaAt(program, offset))}</td>
                    <td style={{ color: "var(--text-muted)" }}>{fmtInt(placedAt(program, offset))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Program details */}
        <section>
          <h3
            style={{
              marginBottom: "0.625rem",
              fontSize: "0.6875rem",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
            }}
          >
            Program Detayları
          </h3>
          <div
            style={{
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-elevated)",
              overflow: "hidden",
            }}
          >
            {[
              ["ÖSYM Kodu", codeOf(program)],
              ["Fakülte / Birim", facultyOf(program)],
              ["Üniversite Türü", uniTypeOf(program)],
              ["Şehir / İlçe", `${cityOf(program)} / ${pick(program, "ilceAdi", "ilce_adi") || "—"}`],
              ["Öğrenim Dili", languageOf(program)],
              ["Öğretim Türü", pick(program, "ogrenimTuruAdi", "ogrenim_turu_adi") || "—"],
              ["Burs / Ücret", scholarshipOf(program)],
              ["Süre", pick(program, "ogrenimSuresi", "ogrenim_suresi") ? `${pick(program, "ogrenimSuresi", "ogrenim_suresi")} yıl` : "—"],
              ["Akreditasyon", pick(program, "akreditasyonAck", "akreditasyon") || "—"],
              ["Prof. / Doç. / Dr.", `${pick(program, "prof") ?? "—"} / ${pick(program, "doc") ?? "—"} / ${pick(program, "dou") ?? "—"}`],
            ].map(([label, value], index) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.625rem 1rem",
                  borderTop: index > 0 ? "1px solid var(--border-subtle)" : "none",
                }}
              >
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 500 }}>{label}</span>
                <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", fontWeight: 600, textAlign: "right" }}>{value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Conditions */}
      {Array.isArray(program.kosulList) && program.kosulList.length > 0 && (
        <section
          style={{
            marginTop: "1.5rem",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-elevated)",
            padding: "1.125rem 1.25rem",
          }}
        >
          <h3
            style={{
              marginBottom: "0.75rem",
              fontSize: "0.6875rem",
              fontWeight: 600,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--text-muted)",
            }}
          >
            Özel Koşullar ve Açıklamalar
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {program.kosulList.map((condition, index) => (
              <details
                key={`${Object.keys(condition)[0]}-${index}`}
                style={{
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-overlay)",
                  padding: "0.75rem 1rem",
                  fontSize: "0.8125rem",
                }}
              >
                <summary
                  style={{ fontWeight: 600, color: "var(--text-accent)", cursor: "pointer" }}
                >
                  Koşul {Object.keys(condition)[0]}
                </summary>
                <p
                  style={{
                    marginTop: "0.625rem",
                    color: "var(--text-secondary)",
                    lineHeight: 1.7,
                    paddingLeft: "0.75rem",
                    borderLeft: "2px solid var(--info-border)",
                  }}
                >
                  {Object.values(condition)[0]}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* Netler section */}
      <section
        style={{
          marginTop: "1.5rem",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-subtle)",
          background: "var(--bg-elevated)",
          padding: "1.125rem 1.25rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "1rem" }}>
          <div>
            <h3
              style={{
                fontSize: "0.6875rem",
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--text-muted)",
              }}
            >
              Son Yerleşen Adayın Net Ortalamaları
            </h3>
            <p style={{ fontSize: "0.6875rem", color: "var(--text-muted)", marginTop: "0.125rem" }}>YÖK Atlas canlı verileri</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            disabled={netLoading}
            onClick={loadNetRows}
            style={{ flexShrink: 0 }}
          >
            {netLoading ? "Yükleniyor…" : netRows.length ? "Yenile" : "Netleri Göster"}
          </button>
        </div>

        {netRows.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {netRows.map((row, index) => (
              <article
                key={`${pick(row, "yil")}-${index}`}
                style={{
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-overlay)",
                  padding: "0.875rem 1rem",
                }}
              >
                <header
                  style={{
                    marginBottom: "0.75rem",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: "0.625rem",
                    borderBottom: "1px solid var(--border-subtle)",
                  }}
                >
                  <strong style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--primary-300)" }}>
                    {pick(row, "yil") || "—"} Yılı Netleri
                  </strong>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Taban: <strong style={{ color: "var(--text-secondary)" }}>{fmtScore(num(pick(row, "tabanPuan", "taban_puan")))}</strong>
                    {" · "}OBP: <strong style={{ color: "var(--text-secondary)" }}>{fmtScore(num(pick(row, "obp")))}</strong>
                  </span>
                </header>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "0.5rem" }}
                  className="sm:grid-cols-4"
                >
                  {[
                    ["TYT Türkçe", "tytTrkNet", "tyt_trk_net"],
                    ["TYT Sosyal", "tytSosNet", "tyt_sos_net"],
                    ["TYT Mat", "tytMatNet", "tyt_mat_net"],
                    ["TYT Fen", "tytFenNet", "tyt_fen_net"],
                    ["AYT Mat", "aytMatNet", "ayt_mat_net"],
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
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "0.5rem 0.625rem",
                          borderRadius: "var(--radius-sm)",
                          background: "var(--bg-elevated)",
                        }}
                      >
                        <span style={{ fontSize: "0.625rem", fontWeight: 600, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                          {label}
                        </span>
                        <strong style={{ fontSize: "0.875rem", fontWeight: 700, color: "var(--primary-300)" }}>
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

      <p
        style={{
          marginTop: "1.25rem",
          textAlign: "center",
          fontSize: "0.6875rem",
          lineHeight: 1.6,
          color: "var(--text-muted)",
        }}
      >
        Uygunluk etiketleri adayın kendi sıralaması ile son yıl taban sırasının karşılaştırılmasıyla hesaplanır.
      </p>
    </Modal>
  );
}
