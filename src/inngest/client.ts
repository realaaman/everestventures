import { Inngest } from "inngest";

// One client for the whole app. Event names follow "area/thing.verb".
export const inngest = new Inngest({ id: "visibloom" });
