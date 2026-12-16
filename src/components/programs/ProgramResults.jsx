import {
  cityOf,
  codeOf,
  fmtInt,
  guideYearOf,
  historicalQuotaAt,
  placementYearOf,
  programOf,
  quotaAt,
  rankAt,
  riskOf,
  scoreTypeOf,
  trendOf,
  uniOf,
  uniTypeOf,
} from "../../lib/program-utils";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  SearchIcon,
} from "../ui/Icons";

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

const uniTypeLabel = (program) => {
  const type = uniTypeOf(program);
  if (type === "DEVLET") return "Devlet";
  if (type === "VAKIF") return "Vakıf";
  return type;
};

function RiskAndTrend({ program, profile, inline = false }) {
  const risk = riskOf(program, profile);
  const trend = trendOf(program);
  return (
    <div className={inline ? "flex flex-wrap items-center gap-x-3 gap-y-1" : "flex flex-col gap-1"}>
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: riskColor[risk.key] || riskColor.unknown }}
        />
        <span>{risk.label}</span>
      </span>
      <span
        className="font-mono-num text-[11px]"
        style={{ color: trendColor[trend.key] || trendColor.unknown }}
      >
        {trend.label}
      </span>
    </div>
  );
}

function TogglePrefButton({ preferred, onToggle }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 text-xs font-medium transition-colors duration-150 ${
        preferred
          ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
          : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
      }`}
    >
      {preferred ? (
        <>
          <CheckIcon size={14} />
          <span>Listede</span>
        </>
      ) : (
        <>
          <PlusIcon size={14} />
          <span>Ekle</span>
        </>
      )}
    </button>
  );
}

export default function ProgramResults({
  programs,
  loading,
  preferences,
  profile,
  onTogglePreference,
  onDetails,
  page,
  pageData,
  onPage,
}) {
  const totalPages = pageData.totalPages ?? pageData.total_pages ?? 1;
  const yearOffsets = [0, 1, 2, 3];
  const guideYear = programs[0] ? guideYearOf(programs[0]) : new Date().getFullYear();

  return (
    <>
      <section className="surface overflow-hidden">
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8">
            <div className="spinner" aria-hidden="true" />
            <span className="text-xs text-[var(--text-muted)]">Programlar yükleniyor</span>
          </div>
        ) : programs.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
              <SearchIcon size={18} />
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Sonuç bulunamadı
            </h3>
            <p className="max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
              Arama ölçütlerinize uyan program bulunamadı. Filtreleri genişletip tekrar deneyebilirsiniz.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="divide-y divide-[var(--border-subtle)] md:hidden">
              {programs.map((program) => {
                const code = codeOf(program);
                const preferred = preferences.some((item) => codeOf(item) === code);
                return (
                  <article
                    key={code}
                    role="button"
                    tabIndex={0}
                    onClick={() => onDetails(program)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && event.target === event.currentTarget) {
                        onDetails(program);
                      }
                    }}
                    className={`cursor-pointer p-4 transition-colors duration-150 hover:bg-[rgba(52,211,153,0.05)] ${
                      preferred ? "border-l-[3px] border-l-[var(--accent)] bg-[rgba(16,185,129,0.08)]" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium leading-snug text-[var(--text-primary)]">
                          {programOf(program)}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {uniOf(program)} · {cityOf(program)}
                        </p>
                      </div>
                      <TogglePrefButton
                        preferred={preferred}
                        onToggle={() => onTogglePreference(program)}
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className={`score-badge score-${scoreTypeOf(program)} px-1.5 py-0.5 text-xs`}>
                          {scoreTypeOf(program)}
                        </span>
                        <span className="text-[var(--text-secondary)]">{uniTypeLabel(program)}</span>
                        <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                          {code}
                        </span>
                      </div>
                      <RiskAndTrend program={program} profile={profile} inline />
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2">
                      {yearOffsets.map((offset) => (
                        <div key={offset} className="min-w-0 text-center">
                          <div
                            className={`font-mono-num text-[11px] ${
                              offset === 0
                                ? "font-medium text-[var(--text-primary)]"
                                : "text-[var(--text-muted)]"
                            }`}
                          >
                            {placementYearOf(program, offset) || "—"}
                          </div>
                          <div
                            className={`font-mono-num mt-0.5 truncate text-xs ${
                              offset === 0
                                ? "font-semibold text-[var(--accent-text)]"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            {fmtInt(rankAt(program, offset))}
                          </div>
                          <div className="font-mono-num mt-0.5 text-[11px] text-[var(--text-muted)]">
                            K:{fmtInt(historicalQuotaAt(program, offset))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden w-full overflow-x-auto md:block">
              <table className="data-table min-w-[980px] table-fixed">
                <colgroup>
                  <col className="w-[290px]" />
                  <col className="w-[110px]" />
                  <col className="w-[96px]" />
                  <col className="w-[68px]" />
                  <col className="w-[74px]" />
                  <col className="w-[100px]" />
                  <col className="w-[92px]" />
                  <col className="w-[152px]" />
                  <col className="w-[100px]" />
                </colgroup>
                <thead>
                  <tr>
                    <th>Program ve üniversite</th>
                    <th>Şehir</th>
                    <th>Puan türü</th>
                    <th className="text-right">Yıl</th>
                    <th className="text-right">Kont.</th>
                    <th className="text-right">Başarı sırası</th>
                    <th className="text-right">{guideYear} kont.</th>
                    <th>Durum ve eğilim</th>
                    <th className="text-right">Liste</th>
                  </tr>
                </thead>
                <tbody>
                  {programs.map((program) => {
                    const code = codeOf(program);
                    const preferred = preferences.some((item) => codeOf(item) === code);
                    return (
                      <tr
                        key={code}
                        onClick={() => onDetails(program)}
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && event.target === event.currentTarget) {
                            onDetails(program);
                          }
                        }}
                        className={`cursor-pointer ${
                          preferred ? "border-l-[3px] border-l-[var(--accent)] bg-[rgba(16,185,129,0.08)]" : ""
                        }`}
                      >
                        <td className="min-w-0">
                          <div className="line-clamp-2 text-[13px] font-medium leading-snug text-[var(--text-primary)]">
                            {programOf(program)}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            <span className="truncate">{uniOf(program)}</span>
                            <span className="font-mono-num shrink-0 text-[11px] text-[var(--text-muted)]">
                              {code}
                            </span>
                          </div>
                        </td>

                        <td className="whitespace-nowrap text-xs text-[var(--text-secondary)]">
                          {cityOf(program)}
                        </td>

                        <td>
                          <span className={`score-badge score-${scoreTypeOf(program)} px-1.5 py-0.5 text-xs`}>
                            {scoreTypeOf(program)}
                          </span>
                          <span className="mt-1 block text-[11px] text-[var(--text-muted)]">
                            {uniTypeLabel(program)}
                          </span>
                        </td>

                        <td className="px-2 py-2 text-right">
                          {yearOffsets.map((offset) => (
                            <div
                              key={offset}
                              className={`font-mono-num h-5 leading-5 text-xs ${
                                offset === 0
                                  ? "font-medium text-[var(--text-primary)]"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              {placementYearOf(program, offset) || "—"}
                            </div>
                          ))}
                        </td>

                        <td className="px-2 py-2 text-right">
                          {yearOffsets.map((offset) => (
                            <div
                              key={offset}
                              className={`font-mono-num h-5 leading-5 text-xs ${
                                offset === 0
                                  ? "font-medium text-[var(--text-primary)]"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              {fmtInt(historicalQuotaAt(program, offset))}
                            </div>
                          ))}
                        </td>

                        <td className="px-2 py-2 text-right">
                          {yearOffsets.map((offset) => (
                            <div
                              key={offset}
                              className={`font-mono-num h-5 leading-5 text-xs ${
                                offset === 0
                                  ? "font-semibold text-[var(--accent-text)]"
                                  : "text-[var(--text-secondary)]"
                              }`}
                            >
                              {fmtInt(rankAt(program, offset))}
                            </div>
                          ))}
                        </td>

                        <td className="text-right whitespace-nowrap">
                          <span className="font-mono-num block text-sm font-semibold text-[var(--text-primary)]">
                            {fmtInt(quotaAt(program))}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">Kılavuz</span>
                        </td>

                        <td>
                          <RiskAndTrend program={program} profile={profile} />
                        </td>

                        <td className="text-right">
                          <TogglePrefButton
                            preferred={preferred}
                            onToggle={() => onTogglePreference(program)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {totalPages > 1 && (
        <div className="surface mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <button
            type="button"
            className="btn-secondary"
            disabled={page === 0}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeftIcon size={15} />
            <span>Önceki</span>
          </button>
          <span className="font-mono-num text-xs text-[var(--text-muted)]">
            Sayfa <strong className="font-medium text-[var(--text-primary)]">{page + 1}</strong> /{" "}
            {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={page >= totalPages - 1}
            onClick={() => onPage(page + 1)}
          >
            <span>Sonraki</span>
            <ChevronRightIcon size={15} />
          </button>
        </div>
      )}
    </>
  );
}
