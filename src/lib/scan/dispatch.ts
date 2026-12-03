import "server-only";
import { after } from "next/server";
import { inngest } from "@/inngest/client";
import { runScan } from "./pipeline";
import { prepareScan } from "./research";
import { failScan, finishScan, loadScan, markRunning, saveAnswer } from "./store";

/** True when scans should go through the Inngest queue (prod keys or local dev server). */
export const queueConfigured = () => Boolean(process.env.INNGEST_EVENT_KEY || process.env.INNGEST_DEV);

/**
 * Start a scan. With Inngest configured, it's a durable background job.
 * Without it (early days), the scan runs in this server process right after
 * the response is sent — fine for sample scans and light real traffic.
 */
export async function dispatchScan(scanId: string) {
  if (queueConfigured()) {
    await inngest.send({ name: "scan/requested", data: { scanId } });
    return;
  }
  after(async () => {
    try {
      await markRunning(scanId);
      await prepareScan(scanId).catch((e) => console.error("research failed", e));
      const scan = await loadScan(scanId);
      const { report, answers } = await runScan(scan.business, scan.plan, (a) => saveAnswer(scan, a));
      await finishScan(scan, report, answers);
    } catch (e) {
      await failScan(scanId, e instanceof Error ? e.message : "Scan failed");
    }
  });
}
