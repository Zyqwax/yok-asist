"use client";

import { useApp } from "../../context/AppContext";
import { CheckIcon } from "../ui/Icons";

export default function ProfilePageContent() {
  const { profile, saveProfile } = useApp();

  return (
    <main className="hero-spotlight mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Aday profilim
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
            YKS başarı sıranız ve puanınız, programların uygunluk etiketlerini hesaplamada kullanılır.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
          <CheckIcon size={14} className="text-[var(--success-text)]" />
          <span>Değişiklikler tarayıcıda otomatik kaydedilir</span>
        </span>
      </header>

      <section className="surface p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-elevated flex flex-col gap-1.5 p-4">
            <label className="form-label" htmlFor="score-type">
              Puan türü
            </label>
            <select
              id="score-type"
              value={profile.scoreType}
              onChange={(event) => saveProfile({ ...profile, scoreType: event.target.value })}
            >
              <option>SAY</option>
              <option>EA</option>
              <option>SÖZ</option>
              <option>DİL</option>
              <option>TYT</option>
            </select>
          </div>

          <div className="surface-elevated flex flex-col gap-1.5 p-4">
            <label className="form-label" htmlFor="user-rank">
              Başarı sıralamam
            </label>
            <input
              id="user-rank"
              type="number"
              inputMode="numeric"
              className="font-mono-num font-medium text-[var(--accent-text)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              value={profile.rank}
              onChange={(event) => saveProfile({ ...profile, rank: event.target.value })}
              placeholder="35054"
            />
          </div>

          <div className="surface-elevated flex flex-col gap-1.5 p-4">
            <label className="form-label" htmlFor="user-score">
              Yerleştirme puanım
            </label>
            <input
              id="user-score"
              type="number"
              inputMode="decimal"
              className="font-mono-num [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              value={profile.score}
              onChange={(event) => saveProfile({ ...profile, score: event.target.value })}
              placeholder="480.99"
            />
          </div>

          <div className="surface-elevated flex flex-col gap-1.5 p-4">
            <label className="form-label" htmlFor="max-prefs">
              Maksimum tercih
            </label>
            <input
              id="max-prefs"
              type="number"
              inputMode="numeric"
              className="font-mono-num [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              min="1"
              max="24"
              value={profile.maxPrefs}
              onChange={(event) =>
                saveProfile({
                  ...profile,
                  maxPrefs: Math.min(24, Math.max(1, Number(event.target.value) || 24)),
                })
              }
            />
          </div>
        </div>

        {/* Risk thresholds reference */}
        <div className="mt-5 grid gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-3">
          {[
            {
              label: "İddialı",
              color: "var(--warning-text)",
              rule: "Sıralama oranı > %114",
              desc: "Aday sıranız programın son taban sırasından daha gerideyse.",
            },
            {
              label: "Dengeli",
              color: "var(--accent-text)",
              rule: "Sıralama oranı %87 – %114",
              desc: "Aday sıranız programın son taban sırasına yakın aralıktaysa.",
            },
            {
              label: "Güvenli",
              color: "var(--success-text)",
              rule: "Sıralama oranı < %87",
              desc: "Aday sıranız programın son taban sırasından belirgin biçimde öndeyse.",
            },
          ].map(({ label, color, rule, desc }) => (
            <div key={label} className="surface-elevated p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {label}
                </span>
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">{rule}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{desc}</p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-[var(--text-muted)]">
          Tüm profil ve tercih verileri yalnız kendi tarayıcınızda (Local Storage) saklanır.
        </p>
      </section>
    </main>
  );
}
