import {
  fmtInt,
  fmtScore,
  historicalQuotaAt,
  placementYearOf,
  rankAt,
  scoreAt,
} from "../../lib/program-utils";

function ChangeArrow({ current, previous, lowerIsBetter = false }) {
  if (current == null || previous == null || current === previous) return null;
  const improved = lowerIsBetter ? current < previous : current > previous;
  return (
    <span
      className="ml-1.5 inline-flex items-center text-xs font-medium"
      style={{ color: improved ? "var(--success-text)" : "var(--danger-text)" }}
      title={improved ? "Önceki yıla göre iyileşti" : "Önceki yıla göre geriledi"}
      aria-label={improved ? "İyileşti" : "Geriledi"}
    >
      {improved ? "↑" : "↓"}
    </span>
  );
}

export default function HistorySummary({ program }) {
  return (
    <div className="surface-elevated overflow-x-auto">
      <table className="data-table min-w-[32rem]">
        <thead>
          <tr>
            <th>Yıl</th>
            <th className="text-right">Taban puan</th>
            <th className="text-right">Başarı sırası</th>
            <th className="text-right">Kontenjan</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3].map((offset) => {
            const score = scoreAt(program, offset);
            const prevScore = offset < 3 ? scoreAt(program, offset + 1) : null;
            const rank = rankAt(program, offset);
            const prevRank = offset < 3 ? rankAt(program, offset + 1) : null;
            const quota = historicalQuotaAt(program, offset);
            const prevQuota = offset < 3 ? historicalQuotaAt(program, offset + 1) : null;

            return (
              <tr key={offset}>
                <td className="font-mono-num font-medium text-[var(--text-primary)]">
                  {placementYearOf(program, offset)}
                </td>
                <td className="font-mono-num text-right whitespace-nowrap text-[var(--text-secondary)]">
                  {fmtScore(score)}
                  <ChangeArrow current={score} previous={prevScore} />
                </td>
                <td className="font-mono-num text-right whitespace-nowrap font-medium text-[var(--accent-text)]">
                  {fmtInt(rank)}
                  <ChangeArrow current={rank} previous={prevRank} lowerIsBetter />
                </td>
                <td className="font-mono-num text-right whitespace-nowrap text-[var(--text-secondary)]">
                  {fmtInt(quota)}
                  <ChangeArrow current={quota} previous={prevQuota} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
