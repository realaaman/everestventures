import { askOne } from "@/lib/scan/pipeline";
import { prepareScan } from "@/lib/scan/research";
import { buildReport } from "@/lib/scan/score";
import { failScan, finishScan, loadScan, markRunning, saveAnswer } from "@/lib/scan/store";
import { inngest } from "./client";

// Smoke-test job: proves the queue is wired end to end (send "system/ping").
export const ping = inngest.createFunction(
  { id: "system-ping", triggers: [{ event: "system/ping" }] },
  async ({ event, step }) => {
    const at = await step.run("record", () => new Date().toISOString());
    return { pong: true, at, data: event.data };
  },
);

// The scan: every (prompt × engine × run) is its own durable, retried step,
// run in parallel. Each step saves its answer as soon as it lands, which is
// what the live results page shows filling in.
export const runScanJob = inngest.createFunction(
  {
    id: "scan-run",
    triggers: [{ event: "scan/requested" }],
    retries: 2,
    concurrency: { limit: 20 },
    onFailure: async ({ event }) => {
      const scanId = (event.data.event.data as { scanId: string }).scanId;
      await failScan(scanId, "The scan couldn't finish. Please try again.");
    },
  },
  async ({ event, step }) => {
    const scanId = (event.data as { scanId: string }).scanId;
    // New businesses: research how their customers really ask, then write their own questions.
    await step.run("research", () => prepareScan(scanId).catch((e) => console.error("research step failed", e)));
    const scan = await step.run("load", async () => {
      await markRunning(scanId);
      return loadScan(scanId);
    });

    const steps: Promise<unknown>[] = [];
    scan.plan.prompts.forEach((prompt, i) => {
      for (const engine of scan.plan.engines) {
        for (let run = 0; run < scan.plan.runs; run++) {
          steps.push(
            step.run(`ask-${engine}-${i}-${run}`, async () => {
              const a = await askOne(scan.business, engine, prompt, i, run);
              await saveAnswer(scan, a);
              // Keep step state small: the report doesn't need the answer text.
              return { ...a, text: "" };
            }),
          );
        }
      }
    });
    const answers = (await Promise.all(steps)) as Parameters<typeof buildReport>[2];

    return step.run("score", async () => {
      const report = buildReport(scan.business, scan.plan.prompts, answers);
      await finishScan(scan, report, answers);
      return { score: report.score };
    });
  },
);

export const functions = [ping, runScanJob];
