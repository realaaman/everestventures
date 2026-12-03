import { inngest } from "./client";

// Smoke-test job: proves the queue is wired end to end (send "system/ping").
// The scan pipeline (milestone 1) is added alongside it as "scan/requested".
export const ping = inngest.createFunction(
  { id: "system-ping", triggers: [{ event: "system/ping" }] },
  async ({ event, step }) => {
    const at = await step.run("record", () => new Date().toISOString());
    return { pong: true, at, data: event.data };
  },
);

export const functions = [ping];
