import type { EngineId, ScanReport } from "@/lib/scan/types";
import { ENGINE_LABELS } from "@/lib/scan/types";
import type { Traffic } from "@/lib/traffic";

// "Today's brief": what changed for a business since its previous scan, in plain
// words, most important first. Everything here is computed from stored data;
// nothing is guessed or written by AI.

export type BriefItem = { tone: "good" | "bad" | "info"; title: string; detail?: string; view?: string };
export type Brief = { headline: string; items: BriefItem[]; since: string | null };

type Fix = { title: string; impact: number | null; status: string };

const namedIn = (p: ScanReport["prompts"][number]) => Object.values(p.byEngine).some((e) => (e?.named ?? 0) > 0);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function buildBrief(o: { latest: ScanReport; prev: ScanReport | null; prevAt: string | null; fixes: Fix[]; traffic: Traffic | null; siteActions: string[] }): Brief {
  const { latest, prev } = o;
  const items: BriefItem[] = [];

  // Score.
  if (prev) {
    const d = latest.score - prev.score;
    if (d >= 3) items.push({ tone: "good", title: `Visibility up ${d} points, to ${latest.score}/100`, detail: `From ${prev.score} at the previous check.`, view: "visibility" });
    else if (d <= -3) items.push({ tone: "bad", title: `Visibility down ${-d} points, to ${latest.score}/100`, detail: `From ${prev.score} at the previous check. The details below show where.`, view: "visibility" });
    else items.push({ tone: "info", title: `Visibility steady at ${latest.score}/100`, detail: `${prev.score} at the previous check.`, view: "visibility" });
  } else {
    items.push({ tone: "info", title: `Your starting point: ${latest.score}/100`, detail: "This is your first check. From the next one on, this brief shows what changed.", view: "visibility" });
  }

  // Engines that moved.
  if (prev) {
    for (const [e, now] of Object.entries(latest.engineScores) as [EngineId, number][]) {
      const before = prev.engineScores[e];
      if (before === undefined) continue;
      const d = now - before;
      const name = ENGINE_LABELS[e] ?? e;
      if (before === 0 && now > 0) items.push({ tone: "good", title: `${name} now mentions you`, detail: `It didn't at the previous check (now ${now}/100).`, view: "visibility" });
      else if (now === 0 && before > 0) items.push({ tone: "bad", title: `${name} stopped mentioning you`, detail: `It scored you ${before}/100 last time.`, view: "visibility" });
      else if (Math.abs(d) >= 15) items.push({ tone: d > 0 ? "good" : "bad", title: `${name} ${d > 0 ? "up" : "down"} ${Math.abs(d)} points`, detail: `${before} → ${now}/100.`, view: "visibility" });
    }
  }

  // Questions won and lost.
  if (prev) {
    const before = new Map(prev.prompts.map((p) => [p.text.toLowerCase(), namedIn(p)]));
    const won = latest.prompts.filter((p) => namedIn(p) && before.get(p.text.toLowerCase()) === false);
    const lost = latest.prompts.filter((p) => !namedIn(p) && before.get(p.text.toLowerCase()) === true);
    if (won.length) items.push({ tone: "good", title: `AI now recommends you for ${plural(won.length, "more question")}`, detail: won.slice(0, 2).map((p) => `“${p.text}”`).join(" · "), view: "visibility" });
    if (lost.length) items.push({ tone: "bad", title: `You dropped out of ${plural(lost.length, "answer")}`, detail: lost.slice(0, 2).map((p) => `“${p.text}”`).join(" · "), view: "visibility" });
  }

  // Competitors.
  const top = latest.competitors.slice(0, 5);
  if (prev) {
    const had = new Set(prev.competitors.slice(0, 8).map((c) => c.name.toLowerCase()));
    const fresh = top.filter((c) => !had.has(c.name.toLowerCase()));
    if (fresh.length) items.push({ tone: "bad", title: `New competitor in AI answers: ${fresh[0].name}`, detail: fresh.length > 1 ? `Also new: ${fresh.slice(1, 3).map((c) => c.name).join(", ")}.` : `Named ${plural(fresh[0].mentions, "time")} this check.`, view: "competitors" });
  } else if (top[0]) {
    items.push({ tone: "info", title: `AI recommends ${top[0].name} most`, detail: `Named ${plural(top[0].mentions, "time")} in the answers we checked.`, view: "competitors" });
  }

  // A source AI trusts that doesn't mention them.
  const gap = latest.sources.find((s) => s.citations >= 2 && s.mentionsTarget === 0);
  if (gap) items.push({ tone: "info", title: `AI keeps citing ${gap.domain}`, detail: `It was cited ${plural(gap.citations, "time")}, and you're not on it yet. Getting listed there is one of the fastest wins.`, view: "visibility" });

  // Website traffic.
  const t = o.traffic;
  if (t && (t.thisWeek.views || t.lastWeek.views)) {
    const v = t.thisWeek.visits;
    const lv = t.lastWeek.visits;
    const pct = lv ? Math.round(((v - lv) / lv) * 100) : null;
    items.push({
      tone: pct !== null && pct <= -15 ? "bad" : pct !== null && pct >= 10 ? "good" : "info",
      title: `${plural(v, "website visit")} this week${pct !== null ? ` (${pct >= 0 ? "+" : ""}${pct}%)` : ""}`,
      detail: t.thisWeek.ai ? `${plural(t.thisWeek.ai, "visit")} came straight from AI assistants${t.aiBy[0] ? `, mostly ${t.aiBy[0].label}` : ""}.` : "None from AI assistants yet. That's what the fixes below are for.",
      view: "website",
    });
  }

  // What the autopilot did.
  if (o.siteActions.length) items.push({ tone: "good", title: "Your website was updated for you", detail: o.siteActions.slice(0, 2).join(" · "), view: "website" });

  // The next best thing to do.
  const open = o.fixes.filter((f) => f.status !== "done" && f.status !== "dismissed");
  const next = [...open].sort((a, b) => (b.impact ?? 0) - (a.impact ?? 0))[0];
  if (next) items.push({ tone: "info", title: `Next best fix: ${next.title}`, detail: `${plural(open.length, "open fix", "open fixes")} in your list.`, view: "recommendations" });

  const good = items.filter((i) => i.tone === "good").length;
  const bad = items.filter((i) => i.tone === "bad").length;
  const headline = !prev
    ? `Your baseline is set at ${latest.score}/100. Here's where to start.`
    : good && !bad
      ? `Good news: ${plural(good, "thing")} moved your way since the last check.`
      : bad && !good
        ? `Heads up: ${plural(bad, "thing")} slipped since the last check.`
        : good && bad
          ? `${good} up, ${bad} down since the last check.`
          : "Quiet week: nothing big changed since the last check.";
  return { headline, items: items.slice(0, 8), since: o.prevAt };
}
