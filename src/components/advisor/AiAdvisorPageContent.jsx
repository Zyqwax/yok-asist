"use client";

import { useState } from "react";
import Link from "next/link";
import { useApp } from "../../context/AppContext";
import {
  cityOf,
  codeOf,
  fmtInt,
  placementYearOf,
  programOf,
  rankAt,
  scoreTypeOf,
  uniOf,
} from "../../lib/program-utils";
import {
  AlertIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CompassIcon,
  InfoIcon,
  PlusIcon,
} from "../ui/Icons";

const toneStyle = {
  reach: {
    borderColor: "var(--warning-border)",
    background: "var(--warning-bg)",
    color: "var(--warning-text)",
  },
  down: {
    borderColor: "var(--danger-border)",
    background: "var(--danger-bg)",
    color: "var(--danger-text)",
  },
  target: {
    borderColor: "var(--accent-border)",
    background: "var(--accent-soft)",
    color: "var(--accent-text)",
  },
  flat: {
    borderColor: "var(--accent-border)",
    background: "var(--accent-soft)",
    color: "var(--accent-text)",
  },
  unknown: {
    borderColor: "var(--border-subtle)",
    background: "var(--bg-elevated)",
    color: "var(--text-muted)",
  },
  safe: {
    borderColor: "var(--success-border)",
    background: "var(--success-bg)",
    color: "var(--success-text)",
  },
  up: {
    borderColor: "var(--success-border)",
    background: "var(--success-bg)",
    color: "var(--success-text)",
  },
};

const initialAnswers = {
  fields: "",
  cities: "",
  cityMode: "prefer",
  degree: "46",
  universityType: "",
  language: "",
  priority: "career",
  riskStyle: "balanced",
  count: 18,
  notes: "",
};

const steps = [
  {
    title: "Hangi bölümleri düşünüyorsun?",
    hint: "Birden fazla alanı virgülle ayırarak yazabilirsiniz.",
  },
  {
    title: "Nerede okumak istersin?",
    hint: "Şehir tercihlerinizi ve esneklik derecenizi seçin.",
  },
  {
    title: "Üniversite yapısı tercihin nedir?",
    hint: "Program düzeyi ve üniversite türünü belirleyin.",
  },
  {
    title: "Öğrenim dili tercihin var mı?",
    hint: "Zorunlu değilse tüm dilleri değerlendirebilirsiniz.",
  },
  {
    title: "En önemli önceliğin ne?",
    hint: "Öneri açıklamaları bu önceliğe göre hazırlanır.",
  },
  {
    title: "Risk yaklaşımın ve tercih sayısı",
    hint: "Son ayrıntıları belirleyip tercih taslağını oluşturun.",
  },
];

export default function AiAdvisorPageContent() {
  const { profile, preferences, savePreferences } = useApp();
  const [answers, setAnswers] = useState(initialAnswers);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const update = (key, value) => setAnswers((current) => ({ ...current, [key]: value }));
  const canContinue = step !== 0 || answers.fields.trim().length >= 2;

  const generate = async () => {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/ai-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, answers }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error([data.message, data.setup].filter(Boolean).join(" "));
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addRecommendations = () => {
    const merged = [...preferences];
    const existing = new Set(merged.map(codeOf));
    for (const item of result.recommendations) {
      if (merged.length >= Number(profile.maxPrefs || 24)) break;
      if (!existing.has(codeOf(item.program))) {
        merged.push(item.program);
        existing.add(codeOf(item.program));
      }
    }
    savePreferences(merged);
  };

  if (!Number(profile.rank)) {
    return (
      <main className="hero-spotlight mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6">
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            AI tercih danışmanı
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            Önerilerin YÖK program sıralamalarıyla eşleştirilebilmesi için aday profilinizde başarı sırası bulunmalıdır.
          </p>
        </header>

        <section className="surface flex min-h-72 flex-col items-center justify-center p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
            <CompassIcon size={20} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            Aday başarı sırası eksik
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            YKS başarı sıranızı kaydettikten sonra tercih sihirbazını kullanabilirsiniz.
          </p>
          <Link href="/profil" className="btn-primary mt-5">
            <span>Profil bilgilerini doldur</span>
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="hero-spotlight mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            AI tercih danışmanı
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            Soruları yanıtlayın; yalnızca YÖK Atlas veritabanındaki gerçek programlar arasından taslak oluşturulsun.
          </p>
        </div>

        <div className="surface-elevated flex shrink-0 items-center gap-3 px-3.5 py-2">
          <span className={`score-badge score-${profile.scoreType} px-2 py-0.5 text-xs`}>
            {profile.scoreType}
          </span>
          <div>
            <span className="block text-[11px] text-[var(--text-muted)]">Aday sırası</span>
            <strong className="font-display font-mono-num text-base font-bold text-[var(--text-primary)]">
              {fmtInt(Number(profile.rank))}
            </strong>
          </div>
        </div>
      </header>

      {error && (
        <div role="alert" className="status-bar error mb-4">
          <AlertIcon size={16} />
          <span>{error}</span>
        </div>
      )}

      {!result && !loading && (
        <section className="surface p-5 sm:p-6">
          {/* Step progress */}
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono-num text-xs font-medium text-[var(--accent-text)]">
                Adım {step + 1} / {steps.length}
              </span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {steps[step].title}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full transition-[width] duration-200"
                style={{
                  width: `${((step + 1) / steps.length) * 100}%`,
                  background: "linear-gradient(90deg, var(--accent) 0%, var(--amber-text) 100%)",
                }}
              />
            </div>
          </div>

          <div className="mb-5 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <InfoIcon size={15} className="text-[var(--accent-text)]" />
            <span>{steps[step].hint}</span>
          </div>

          <div className="min-h-52 py-1">
            {step === 0 && (
              <div className="flex flex-col gap-1.5">
                <label className="form-label" htmlFor="fields-input">
                  İlgilendiğiniz bölüm veya alanlar
                </label>
                <input
                  id="fields-input"
                  autoFocus
                  value={answers.fields}
                  onChange={(event) => update("fields", event.target.value)}
                  placeholder="Bilgisayar Mühendisliği, Tıp, Hukuk, Mimarlık"
                />
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="form-label" htmlFor="cities-input">
                    Tercih edilen şehirler
                  </label>
                  <input
                    id="cities-input"
                    autoFocus
                    value={answers.cities}
                    onChange={(event) => update("cities", event.target.value)}
                    placeholder="İstanbul, Ankara, İzmir, Eskişehir"
                  />
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    ["strict", "Yalnızca bunlar", "Şehirler kesin koşulum"],
                    ["prefer", "Öncelik ver", "Esnek olabilirim"],
                    ["any", "Fark etmez", "Tüm şehirleri incele"],
                  ].map(([mode, title, text]) => (
                    <button
                      key={mode}
                      type="button"
                      className={`choice-btn ${answers.cityMode === mode ? "active" : ""}`}
                      onClick={() => update("cityMode", mode)}
                    >
                      <strong className="text-sm font-medium text-[var(--text-primary)]">
                        {title}
                      </strong>
                      <span className="mt-1 text-xs text-[var(--text-muted)]">{text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="form-label" htmlFor="degree-select">
                    Program türü
                  </label>
                  <select
                    id="degree-select"
                    value={answers.degree}
                    onChange={(event) => update("degree", event.target.value)}
                  >
                    <option value="46">Lisans (4 yıl)</option>
                    <option value="47">Ön Lisans (2 yıl)</option>
                    <option value="">Fark etmez</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="form-label" htmlFor="unitype-select">
                    Üniversite türü
                  </label>
                  <select
                    id="unitype-select"
                    value={answers.universityType}
                    onChange={(event) => update("universityType", event.target.value)}
                  >
                    <option value="">Fark etmez</option>
                    <option value="DEVLET">Devlet</option>
                    <option value="VAKIF">Vakıf</option>
                  </select>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-1.5">
                <label className="form-label" htmlFor="lang-select">
                  Öğrenim dili
                </label>
                <select
                  id="lang-select"
                  value={answers.language}
                  onChange={(event) => update("language", event.target.value)}
                >
                  <option value="">Fark etmez (tüm diller)</option>
                  <option value="Türkçe">Türkçe</option>
                  <option value="İngilizce">İngilizce</option>
                  <option value="Almanca">Almanca</option>
                  <option value="Fransızca">Fransızca</option>
                </select>
              </div>
            )}

            {step === 4 && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {[
                  ["career", "Kariyer olanakları", "Mezuniyet sonrası iş fırsatları ve sektör gücü"],
                  ["academic", "Akademik kalite", "Kadro yetkinliği ve araştırma kalitesi"],
                  ["campus", "Kampüs ve şehir yaşamı", "Sosyal imkânlar ve öğrenci hayatı"],
                  ["cost", "Maliyet ve burs", "Devlet, burs ve yaşam maliyeti dengesi"],
                  ["abroad", "Yurt dışı ve dil", "Uluslararası değişim programları"],
                ].map(([value, title, text]) => (
                  <button
                    key={value}
                    type="button"
                    className={`choice-btn ${answers.priority === value ? "active" : ""}`}
                    onClick={() => update("priority", value)}
                  >
                    <strong className="text-sm font-medium text-[var(--text-primary)]">
                      {title}
                    </strong>
                    <span className="mt-1 text-xs text-[var(--text-muted)]">{text}</span>
                  </button>
                ))}
              </div>
            )}

            {step === 5 && (
              <div className="flex flex-col gap-5">
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {[
                    ["ambitious", "İddialı", "Yüksek hedefli programlar"],
                    ["balanced", "Dengeli", "Dengeli dağıtılmış risk grubu"],
                    ["safe", "Güvenli", "Güvenli yerleşme odaklı"],
                  ].map(([value, title, text]) => (
                    <button
                      key={value}
                      type="button"
                      className={`choice-btn ${answers.riskStyle === value ? "active" : ""}`}
                      onClick={() => update("riskStyle", value)}
                    >
                      <strong className="text-sm font-medium text-[var(--text-primary)]">
                        {title}
                      </strong>
                      <span className="mt-1 text-xs text-[var(--text-muted)]">{text}</span>
                    </button>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="form-label" htmlFor="count-input">
                      Önerilecek tercih sayısı
                    </label>
                    <input
                      id="count-input"
                      type="number"
                      className="font-mono-num"
                      min="6"
                      max={profile.maxPrefs || 24}
                      value={answers.count}
                      onChange={(event) => update("count", event.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="form-label" htmlFor="notes-input">
                      Özel not
                    </label>
                    <input
                      id="notes-input"
                      value={answers.notes}
                      onChange={(event) => update("notes", event.target.value)}
                      placeholder="Hazırlık okumak istemiyorum"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              className="btn-secondary"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
            >
              <ChevronLeftIcon size={15} />
              <span>Geri</span>
            </button>

            {step < steps.length - 1 ? (
              <button
                type="button"
                className="btn-primary"
                disabled={!canContinue}
                onClick={() => setStep(step + 1)}
              >
                <span>Devam et</span>
                <ChevronRightIcon size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                disabled={loading}
                onClick={generate}
              >
                <CompassIcon size={15} />
                <span>Tercih listemi hazırla</span>
              </button>
            )}
          </footer>
        </section>
      )}

      {loading && (
        <section className="surface flex min-h-56 flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="spinner" aria-hidden="true" />
          <p className="max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
            YÖK verileri başarı sıranıza göre inceleniyor ve tercih listeniz hazırlanıyor…
          </p>
        </section>
      )}

      {result && (
        <section className="surface p-5 sm:p-6">
          <header className="mb-5 flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-start">
            <div className="min-w-0">
              <span className="font-mono-num inline-flex items-center rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
                {result.model} · {result.candidateCount} program incelendi
              </span>
              <h2 className="mt-3 max-w-3xl text-lg font-semibold leading-snug text-[var(--text-primary)]">
                {result.summary}
              </h2>
              <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
                {result.strategy}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button type="button" className="btn-secondary" onClick={() => setResult(null)}>
                Soruları değiştir
              </button>
              <button type="button" className="btn-primary" onClick={addRecommendations}>
                <PlusIcon size={15} />
                <span>Tercihlerime ekle</span>
              </button>
            </div>
          </header>

          <div className="flex flex-col gap-3">
            {result.recommendations.map((item) => {
              const key =
                item.category === "İddialı"
                  ? "reach"
                  : item.category === "Güvenli"
                    ? "safe"
                    : "target";
              const st = toneStyle[key] || toneStyle.unknown;
              return (
                <article
                  key={codeOf(item.program)}
                  className="surface-elevated flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="font-mono-num grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)]">
                      {String(item.order).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center rounded-[var(--radius-xs)] border px-2 py-0.5 text-[11px] font-medium"
                          style={st}
                        >
                          {item.category}
                        </span>
                        <span
                          className={`score-badge score-${scoreTypeOf(item.program)} px-2 py-0.5 text-[11px]`}
                        >
                          {scoreTypeOf(item.program)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                        {programOf(item.program)}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)]">
                        {uniOf(item.program)} · {cityOf(item.program)}
                      </p>
                      <p className="mt-2 border-l-2 border-[var(--border-strong)] pl-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {item.reason}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-baseline justify-between border-t border-[var(--border-subtle)] pt-2 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <span className="text-xs text-[var(--text-muted)]">
                      {placementYearOf(item.program)} sırası
                    </span>
                    <strong className="font-mono-num text-base font-semibold text-[var(--accent-text)] sm:mt-1">
                      {fmtInt(rankAt(item.program))}
                    </strong>
                  </div>
                </article>
              );
            })}
          </div>

          {result.warnings?.length > 0 && (
            <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-bg)] p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-[var(--warning-text)]">
                <AlertIcon size={15} />
                <span>Dikkat edilmesi gereken noktalar</span>
              </h3>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--warning-text)]">
                {result.warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--text-muted)]">
        AI önerileri karar desteği amacıyla sunulmuştur; tercihlerinizi ÖSYM kılavuzundan kontrol edin.
      </p>
    </main>
  );
}
