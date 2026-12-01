/** Project board for get_project_summary: lines, totals and a budget bar. */
import { ThemeProvider, useToolContext } from "mcp-use/react";
import "../shared.css";

export default function ProjectBoard() {
  const view = useToolContext<"get_project_summary">();
  if (view.status === "pending") return <div className="h-48 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />;
  if (view.status === "error") return <p className="p-4 text-sm text-red-600">{view.error.message}</p>;
  const s = view.toolOutput;
  const budget = s.budget ? Number(s.budget.replace(/[^0-9.]/g, "")) : 0;
  const pct = budget ? Math.min(100, Math.round((s.total_value / budget) * 100)) : 0;

  return (
    <ThemeProvider>
      <div className="scour rounded-2xl border border-neutral-200 bg-white p-4 font-sans dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-baseline justify-between">
          <h2 className="m-0 text-lg font-semibold text-neutral-900 dark:text-neutral-50">{s.project.name}</h2>
          <span className="text-xs text-neutral-500">{s.project.kind}{s.project.client ? ` · ${s.project.client}` : ""}</span>
        </div>
        {s.budget && (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
              <div className={`h-full ${s.over_budget ? "bg-red-500" : "bg-emerald-600"}`} style={{ width: `${pct}%` }} />
            </div>
            <p className="m-0 mt-1 text-xs text-neutral-600 dark:text-neutral-300">
              {s.total} of {s.budget} · {s.over_budget ? "over budget" : `${s.remaining} left`}
            </p>
          </div>
        )}
        <table className="mt-3 w-full border-collapse text-xs">
          <tbody>
            {s.lines.map((l) => (
              <tr key={l.piece_id + l.room} className="border-t border-neutral-100 dark:border-neutral-800">
                <td className="py-2 pr-2 text-neutral-900 dark:text-neutral-100">
                  {l.title}
                  <div className="text-neutral-500">{l.room} · {l.seller}{l.availability === "sold" ? " · SOLD" : ""}</div>
                </td>
                <td className="py-2 text-right text-neutral-600 dark:text-neutral-300">{l.qty}×</td>
                <td className="py-2 pl-2 text-right font-medium text-neutral-900 dark:text-neutral-50">{l.line_total}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-2 flex justify-between border-t border-neutral-200 pt-2 text-sm font-semibold dark:border-neutral-800">
          <span>Total</span>
          <span>{s.total}</span>
        </div>
        {s.warnings.length > 0 && <ul className="m-0 mt-2 pl-4 text-[11px] text-amber-700">{s.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
        <p className="m-0 mt-2 text-[11px] text-neutral-500">
          {s.sellers} seller{s.sellers === 1 ? "" : "s"}{s.longest_lead_time_weeks ? ` · longest lead time ${s.longest_lead_time_weeks} weeks` : ""} · {s.note}
        </p>
      </div>
    </ThemeProvider>
  );
}
