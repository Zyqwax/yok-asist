"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useApp } from "../../context/AppContext";
import {
  cityOf,
  codeOf,
  fmtInt,
  placementYearOf,
  programOf,
  rankAt,
  riskOf,
  scoreTypeOf,
  uniOf,
} from "../../lib/program-utils";
import ProgramDetailModal from "../programs/ProgramDetailModal";
import {
  ArrowUpDownIcon,
  BookmarkIcon,
  CheckIcon,
  DownloadIcon,
  GripIcon,
  PlusIcon,
  PrinterIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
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

const riskSegments = [
  { key: "reach", label: "İddialı", color: "var(--warning-text)" },
  { key: "target", label: "Dengeli", color: "var(--accent-text)" },
  { key: "safe", label: "Güvenli", color: "var(--success-text)" },
  { key: "unknown", label: "Belirsiz", color: "var(--text-muted)" },
];

export default function PreferencesPageContent() {
  const { profile, preferences, savePreferences, togglePreference } = useApp();
  const [message, setMessage] = useState("");
  const [detailProgram, setDetailProgram] = useState(null);
  const [draggedCode, setDraggedCode] = useState(null);
  const [dragOverCode, setDragOverCode] = useState(null);
  const fileRef = useRef(null);
  const dragRef = useRef(null);

  const counts = useMemo(
    () =>
      preferences.reduce(
        (all, program) => ({
          ...all,
          [riskOf(program, profile).key]: (all[riskOf(program, profile).key] || 0) + 1,
        }),
        { reach: 0, target: 0, safe: 0, unknown: 0 },
      ),
    [preferences, profile],
  );

  const smartSort = () => {
    const riskOrder = { reach: 0, target: 1, safe: 2, unknown: 3 };
    const next = [...preferences].sort(
      (left, right) =>
        riskOrder[riskOf(left, profile).key] - riskOrder[riskOf(right, profile).key] ||
        (rankAt(left) ?? Number.MAX_SAFE_INTEGER) - (rankAt(right) ?? Number.MAX_SAFE_INTEGER),
    );
    savePreferences(next);
    setMessage("Tercihlerin risk dağılımı ve başarı sırasına göre sıralandı.");
  };

  const movePreference = (sourceCode, targetCode) => {
    const sourceIndex = preferences.findIndex(
      (program) => String(codeOf(program)) === String(sourceCode),
    );
    const targetIndex = preferences.findIndex(
      (program) => String(codeOf(program)) === String(targetCode),
    );
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return false;

    const next = [...preferences];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    savePreferences(next);
    setMessage(`${sourceIndex + 1}. sıradaki tercih ${targetIndex + 1}. sıraya taşındı.`);
    return true;
  };

  const finishDragging = (handle) => {
    const drag = dragRef.current;
    if (drag?.pointerId != null && handle?.hasPointerCapture?.(drag.pointerId)) {
      handle.releasePointerCapture(drag.pointerId);
    }
    dragRef.current = null;
    setDraggedCode(null);
    setDragOverCode(null);
  };

  const startDragging = (event, programCode) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      sourceCode: String(programCode),
      targetCode: String(programCode),
    };
    setDraggedCode(String(programCode));
    setDragOverCode(String(programCode));
  };

  const updateDragTarget = (event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    const row = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-preference-code]");
    const targetCode = row?.dataset.preferenceCode;
    if (!targetCode || targetCode === dragRef.current.targetCode) return;
    dragRef.current.targetCode = targetCode;
    setDragOverCode(targetCode);
  };

  const dropPreference = (event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    const { sourceCode, targetCode } = dragRef.current;
    movePreference(sourceCode, targetCode);
    finishDragging(event.currentTarget);
  };

  const movePreferenceWithKeyboard = (event, programCode, index) => {
    const destinations = {
      ArrowUp: Math.max(0, index - 1),
      ArrowDown: Math.min(preferences.length - 1, index + 1),
      Home: 0,
      End: preferences.length - 1,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    const targetIndex = destinations[event.key];
    if (targetIndex === index) return;
    movePreference(programCode, codeOf(preferences[targetIndex]));
  };

  const exportPreferences = () => {
    const blob = new Blob([JSON.stringify({ profile, preferences }, null, 2)], {
      type: "application/json",
    });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = "tercih-listem.json";
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  };

  const importPreferences = async (file) => {
    try {
      const parsed = JSON.parse(await file.text());
      const next = Array.isArray(parsed) ? parsed : parsed.preferences;
      if (!Array.isArray(next)) throw new Error();
      savePreferences(next);
      setMessage("Tercih listesi içe aktarıldı.");
    } catch {
      setMessage("Tercih dosyası okunamadı. Geçerli bir JSON dosyası seçin.");
    }
  };

  const totalCount = preferences.length;

  return (
    <main className="preferences-page">
      <header className="prefs-screen-only mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Tercih listem
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            <strong className="font-mono-num font-medium text-[var(--text-primary)]">
              {totalCount}
            </strong>{" "}
            / <span className="font-mono-num">{profile.maxPrefs || 24}</span> tercih · Sürükleyerek veya ok tuşlarıyla sıralayın
          </p>
        </div>

        <Link href="/programlar" className="btn-primary shrink-0">
          <PlusIcon size={15} />
          <span>Program ekle</span>
        </Link>
      </header>

      {message && (
        <div className="status-bar success prefs-screen-only mb-4" role="status">
          <CheckIcon size={15} />
          <span>{message}</span>
        </div>
      )}

      <section className="surface p-4 sm:p-5">
        {/* Toolbar */}
        <div className="prefs-screen-only mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-secondary"
              disabled={totalCount < 2}
              onClick={smartSort}
            >
              <ArrowUpDownIcon size={15} />
              <span>Akıllı sırala</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={totalCount === 0}
              onClick={exportPreferences}
            >
              <DownloadIcon size={15} />
              <span>Dışa aktar</span>
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => fileRef.current?.click()}
            >
              <UploadIcon size={15} />
              <span>İçe aktar</span>
            </button>
            {totalCount > 0 && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => window.print()}
              >
                <PrinterIcon size={15} />
                <span>PDF / Yazdır</span>
              </button>
            )}
          </div>

          {totalCount > 0 && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => savePreferences([])}
            >
              <TrashIcon size={15} />
              <span>Temizle</span>
            </button>
          )}

          <input
            ref={fileRef}
            hidden
            type="file"
            accept=".json"
            onChange={(event) =>
              event.target.files?.[0] && importPreferences(event.target.files[0])
            }
          />
        </div>

        {/* Moment 2: Risk balance summary + segmented proportion bar */}
        <div
          className="prefs-screen-only mb-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
          aria-label="Tercih dengesi"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">Tercih dengesi</span>
            <div className="flex flex-wrap items-center gap-4">
              {riskSegments.map(({ key, label, color }) => (
                <span key={key} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span>{label}</span>
                  <strong className="font-mono-num font-semibold text-[var(--text-primary)]">
                    {counts[key]}
                  </strong>
                </span>
              ))}
            </div>
          </div>

          {totalCount > 0 && (
            <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-base)]">
              {riskSegments.map(({ key, color }) => {
                const count = counts[key];
                if (!count) return null;
                return (
                  <div
                    key={key}
                    style={{
                      width: `${(count / totalCount) * 100}%`,
                      backgroundColor: color,
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* List */}
        <div className="preference-list">
          {totalCount === 0 ? (
            <div className="prefs-screen-only flex min-h-56 flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <BookmarkIcon size={18} />
              </div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Henüz tercih eklenmedi
              </h2>
              <p className="max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                Programlar sayfasından listenize üniversite programı ekleyebilirsiniz.
              </p>
              <Link href="/programlar" className="btn-primary mt-1">
                <span>Programları incele</span>
              </Link>
            </div>
          ) : (
            preferences.map((program, index) => {
              const risk = riskOf(program, profile);
              const st = toneStyle[risk.key] || toneStyle.unknown;
              const programCode = String(codeOf(program));
              const isDragging = draggedCode === programCode;
              const isDragTarget = draggedCode && dragOverCode === programCode && !isDragging;

              return (
                <div
                  key={programCode}
                  data-preference-code={programCode}
                  style={{ borderLeftColor: st.color }}
                  className={`preference-row${isDragging ? " is-dragging" : ""}${
                    isDragTarget ? " is-drag-target" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="preference-drag prefs-screen-only"
                    aria-label={`${index + 1}. tercihi taşı. Ok tuşlarıyla sıralayabilirsiniz.`}
                    title="Sürükleyerek sırala"
                    onPointerDown={(event) => startDragging(event, programCode)}
                    onPointerMove={updateDragTarget}
                    onPointerUp={dropPreference}
                    onPointerCancel={(event) => finishDragging(event.currentTarget)}
                    onKeyDown={(event) => movePreferenceWithKeyboard(event, programCode, index)}
                  >
                    <GripIcon size={15} />
                  </button>

                  <span className="preference-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="preference-info">
                    <button
                      type="button"
                      className="preference-name cursor-pointer border-0 bg-transparent p-0 text-left hover:underline"
                      onClick={() => setDetailProgram(program)}
                      aria-haspopup="dialog"
                      aria-label={`${programOf(program)} programının bilgilerini aç`}
                    >
                      {programOf(program)}
                    </button>
                    <div className="preference-meta">
                      <span className="preference-university">
                        {uniOf(program)} · {cityOf(program)}
                      </span>
                      <span className="preference-detail">
                        {placementYearOf(program)}: {fmtInt(rankAt(program))}
                      </span>
                      <span className="preference-score-type">{scoreTypeOf(program)}</span>
                      <span className="preference-risk" style={st}>
                        {risk.label}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="preference-remove prefs-screen-only"
                    onClick={() => togglePreference(program)}
                    aria-label={`${programOf(program)} programını listeden çıkar`}
                    title="Listeden çıkar"
                  >
                    <XIcon size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      <ProgramDetailModal
        key={codeOf(detailProgram)}
        program={detailProgram}
        onClose={() => setDetailProgram(null)}
        onMessage={(nextMessage) =>
          setMessage(typeof nextMessage === "string" ? nextMessage : nextMessage?.text || "")
        }
      />
    </main>
  );
}
