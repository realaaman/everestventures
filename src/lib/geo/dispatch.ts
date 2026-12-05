import "server-only";
import { after } from "next/server";
import { inngest } from "@/inngest/client";
import { queueConfigured } from "@/lib/scan/dispatch";
import { runInProcess } from "./run";

/** Start an analysis: a durable Inngest job when the queue is set up, otherwise in this process after the response. */
export async function dispatchGeo(id: string) {
  if (queueConfigured()) {
    await inngest.send({ name: "geo/requested", data: { id } });
    return;
  }
  after(() => runInProcess(id));
}
