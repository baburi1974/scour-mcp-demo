/** Carousel of find_pieces results. Save buttons call the app-only quick_save tool. */
import { ModelContext, ThemeProvider, useCallTool, useSendFollowUp, useToolContext } from "mcp-use/react";
import { useState } from "react";
import "../shared.css";

const tints = ["#6b4226", "#a07850", "#3f6b4f", "#c9a24b", "#5c3b20", "#8b5a3c"];

export default function PieceCarousel() {
  const view = useToolContext<"find_pieces">();
  const save = useCallTool("quick_save");
  const followUp = useSendFollowUp();
  const [saved, setSaved] = useState<string[]>([]);

  if (view.status === "pending")
    return (
      <ThemeProvider>
        <div className="flex gap-3 overflow-hidden p-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 w-56 shrink-0 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
      </ThemeProvider>
    );
  if (view.status === "error") return <p className="p-4 text-sm text-red-600">{view.error.message}</p>;

  const out = view.toolOutput;
  return (
    <ThemeProvider>
      <ModelContext content={saved.length ? `User saved from carousel to 'Shortlist': ${saved.join(", ")}` : ""} />
      <div className="scour font-sans">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <span className="text-sm font-medium text-neutral-800 dark:text-neutral-100">
            {out.total} piece{out.total === 1 ? "" : "s"} found
          </span>
          <span className="text-xs text-neutral-500">mock catalog · prices in {out.currency}</span>
        </div>
        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
          {out.results.map((r, i) => (
            <article key={r.id} className="w-60 shrink-0 snap-start overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
              <div className="flex h-32 items-end p-3" style={{ background: `linear-gradient(135deg, ${tints[i % tints.length]}, #f6f3ee)` }}>
                <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-medium text-neutral-700">{r.availability.replace(/_/g, " ")}</span>
              </div>
              <div className="space-y-1 p-3">
                <h3 className="m-0 text-sm font-semibold leading-snug text-neutral-900 dark:text-neutral-50">{r.title}</h3>
                <p className="m-0 text-xs text-neutral-500">{r.maker} · {r.period}</p>
                <p className="m-0 text-xs text-neutral-600 dark:text-neutral-300">{r.dimensions_cm}</p>
                <p className="m-0 text-xs text-neutral-600 dark:text-neutral-300">{r.materials.join(", ")} · {r.location}</p>
                <p className="m-0 pt-1 text-base font-semibold text-neutral-900 dark:text-neutral-50">{r.price}</p>
                {r.fit_notes.length > 0 && <p className="m-0 text-[11px] text-emerald-700 dark:text-emerald-400">{r.fit_notes.join(" · ")}</p>}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    disabled={saved.includes(r.id)}
                    className="flex-1 cursor-pointer rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
                    onClick={async () => {
                      await save.callTool({ piece_id: r.id });
                      setSaved((s) => [...s, r.id]);
                    }}
                  >
                    {saved.includes(r.id) ? "Saved" : "Save"}
                  </button>
                  <button
                    type="button"
                    className="cursor-pointer rounded-full border border-neutral-300 px-3 py-1.5 text-xs text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
                    onClick={() => void followUp({ prompt: `Show me full details and similar options for ${r.id} (${r.title}).` })}
                  >
                    Details
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
        {out.results.length === 0 && out.near_misses.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Almost:</strong>
            <ul className="m-0 mt-1 pl-4">
              {out.near_misses.map((n) => (
                <li key={n.id}>{n.title}: {n.misses}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ThemeProvider>
  );
}
