// Email-safe HTML (tables + inline styles). Brand: cream/orange, Space Grotesk falls back to Arial.

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function layout(o: { site: string; preheader: string; body: string; footer?: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:#F7F4EE;font-family:Inter,Arial,Helvetica,sans-serif;color:#15130F">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${esc(o.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F4EE"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 6px 18px"><a href="${o.site}"><img src="${o.site}/brand/visibloom-logo.png" width="176" height="44" alt="Visibloom" style="display:block;border:0"></a></td></tr>
<tr><td style="background:#FFFFFF;border-radius:22px;padding:32px 30px;border:1px solid #EFE7DC">${o.body}</td></tr>
<tr><td style="padding:18px 8px;font-size:12px;line-height:1.6;color:#8A867C">${o.footer ?? ""}</td></tr>
</table></td></tr></table></body></html>`;
}

export const btn = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:#D4500F;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:16px;padding:14px 26px;border-radius:999px">${esc(label)}</a>`;

export const h1 = (t: string) => `<h1 style="margin:0 0 10px;font-family:'Space Grotesk',Arial,sans-serif;font-size:26px;line-height:1.2;color:#15130F">${t}</h1>`;
export const p = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#3D3A33">${t}</p>`;

export type ReportEmail = {
  site: string;
  url: string;
  business: string;
  city?: string;
  score: number;
  named: number;
  answered: number;
  competitors: { name: string; mentions: number }[];
  fixes: { title: string; detail: string }[];
};

const tone = (s: number) => (s >= 70 ? ["Strong visibility", "#2E9E6B", "#E6F4EC"] : s >= 40 ? ["Needs improvement", "#B26A00", "#FFF1DC"] : ["Mostly invisible to AI", "#C0392B", "#FBE7E4"]);

export function reportEmail(r: ReportEmail) {
  const [label, fg, bg] = tone(r.score);
  const pct = r.answered ? Math.round((r.named / r.answered) * 100) : 0;
  const comps = r.competitors.slice(0, 3);
  const fixes = r.fixes.slice(0, 3);
  const body = `
${h1(`Your AI visibility report for ${esc(r.business)}`)}
${p(`We asked ChatGPT, Gemini, Perplexity, Claude and Google&rsquo;s AI the questions your customers ask${r.city ? ` in ${esc(r.city)}` : ""}. Here&rsquo;s how often they recommend you.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;background:#FBF7F2;border-radius:18px"><tr>
<td style="padding:22px 24px" width="50%"><div style="font-family:'Space Grotesk',Arial,sans-serif;font-size:52px;font-weight:700;line-height:1;color:#15130F">${r.score}<span style="font-size:20px;color:#8A867C">/100</span></div>
<div style="margin-top:10px"><span style="display:inline-block;background:${bg};color:${fg};font-size:13px;font-weight:700;padding:5px 12px;border-radius:999px">${label}</span></div></td>
<td style="padding:22px 24px;font-size:14px;line-height:1.6;color:#3D3A33" width="50%">AI named you in <b>${r.named}</b> of <b>${r.answered}</b> answers (<b>${pct}%</b>).</td>
</tr></table>
${
  comps.length
    ? `<h2 style="margin:0 0 8px;font-size:16px;color:#15130F">Who AI recommends instead</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px">${comps
        .map((c, i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #F0E8DE;font-size:14px"><b style="color:#8A867C">${i + 1}.</b> ${esc(c.name)}</td><td align="right" style="padding:8px 0;border-bottom:1px solid #F0E8DE;font-size:13px;color:#6C695F">named ${c.mentions}×</td></tr>`)
        .join("")}</table>`
    : ""
}
${
  fixes.length
    ? `<h2 style="margin:0 0 8px;font-size:16px;color:#15130F">Your top fixes</h2>${fixes
        .map((f) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:10px"><tr><td width="22" valign="top" style="color:#D4500F;font-size:16px;font-weight:700">&#10003;</td><td style="font-size:14px;line-height:1.5"><b>${esc(f.title)}</b><br><span style="color:#6C695F">${esc(f.detail)}</span></td></tr></table>`)
        .join("")}`
    : ""
}
<div style="margin:26px 0 6px">${btn(r.url, "See your full report")}</div>
${p(`<span style="font-size:13px;color:#8A867C">Your report is saved at this link, so you can come back to it anytime.</span>`)}`;
  const text = `Your AI visibility report for ${r.business}

Score: ${r.score}/100 (${label})
AI named you in ${r.named} of ${r.answered} answers (${pct}%).
${comps.length ? `\nWho AI recommends instead:\n${comps.map((c, i) => `${i + 1}. ${c.name} (named ${c.mentions}x)`).join("\n")}\n` : ""}${fixes.length ? `\nYour top fixes:\n${fixes.map((f) => `- ${f.title}: ${f.detail}`).join("\n")}\n` : ""}
See your full report: ${r.url}
`;
  return {
    subject: `${r.business}: your AI visibility score is ${r.score}/100`,
    html: layout({ site: r.site, preheader: `AI named you in ${r.named} of ${r.answered} answers. See who it recommends instead.`, body, footer: "You’re getting this because you asked for your free AI visibility report on Visibloom." }),
    text,
  };
}

/** Onboarding sequence for people who opted in. Step numbers start at 1. */
export function onboardingEmail(step: number, o: { site: string; url: string; business: string; score: number | null; unsubscribeUrl: string; address: string }) {
  const foot = `You’re getting this because you asked for tips from Visibloom. <a href="${o.unsubscribeUrl}" style="color:#8A867C">Unsubscribe</a><br>${esc(o.address)}`;
  const footText = `\n\nUnsubscribe: ${o.unsubscribeUrl}\n${o.address}`;
  if (step === 1) {
    const body = `${h1("3 quick wins to get AI recommending you")}
${p(`AI assistants build their answers from what they can find and trust about ${esc(o.business)}. These three take under an hour:`)}
${p(`<b>1. Complete your Google Business Profile.</b> Categories, services, hours and a real description. It&rsquo;s the first thing AI reads.`)}
${p(`<b>2. Ask your happiest customers for a review this week</b>, mentioning the service they used. Specific reviews get quoted.`)}
${p(`<b>3. Add an FAQ to your website</b> answering what customers actually ask. AI loves quoting clear answers.`)}
<div style="margin:22px 0 4px">${btn(o.url, "Open your fix list")}</div>`;
    return {
      subject: "3 quick wins to get AI recommending you",
      html: layout({ site: o.site, preheader: "Under an hour of work, and AI starts noticing.", body, footer: foot }),
      text: `3 quick wins to get AI recommending you\n\n1. Complete your Google Business Profile.\n2. Ask happy customers for a specific review this week.\n3. Add an FAQ to your website.\n\nOpen your fix list: ${o.url}${footText}`,
    };
  }
  const body = `${h1("Want us to do the fixes for you?")}
${p(`${o.score !== null ? `${esc(o.business)} scored <b>${o.score}/100</b>. ` : ""}Visibloom Pro does the work every month: listings, review replies, AI-ready content and a website AI can quote, then re-scans so you can see your score move.`)}
${p("No contracts. Cancel anytime.")}
<div style="margin:22px 0 4px">${btn(`${o.site}/#pricing`, "See plans")}</div>`;
  return {
    subject: `Let us get ${o.business} recommended by AI`,
    html: layout({ site: o.site, preheader: "Done-for-you fixes, monthly re-scans, and a site AI can quote.", body, footer: foot }),
    text: `Want us to do the fixes for you?\n\nVisibloom Pro does the work every month and re-scans so you can see your score move.\n\nSee plans: ${o.site}/#pricing${footText}`,
  };
}

export type WeeklyEmail = {
  site: string;
  url: string;
  businesses: { name: string; score: number | null; delta: number | null; visits: number; ai: number; items: { tone: "good" | "bad" | "info"; title: string }[] }[];
};

export function weeklyEmail(w: WeeklyEmail) {
  const mark = { good: ["&#9650;", "#2E9E6B"], bad: ["&#9660;", "#C0392B"], info: ["&#9679;", "#D4500F"] } as const;
  const blocks = w.businesses
    .map(
      (b) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#FBF7F2;border-radius:18px"><tr><td style="padding:20px 22px">
<div style="font-family:'Space Grotesk',Arial,sans-serif;font-size:18px;font-weight:700;color:#15130F">${esc(b.name)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:12px 0 4px"><tr>
<td style="padding-right:26px"><div style="font-size:28px;font-weight:700;color:#15130F;font-family:'Space Grotesk',Arial,sans-serif">${b.score ?? "–"}<span style="font-size:14px;color:#8A867C">/100</span></div><div style="font-size:12px;color:#6C695F">AI visibility${b.delta ? ` <b style="color:${b.delta > 0 ? "#2E9E6B" : "#C0392B"}">${b.delta > 0 ? "+" : ""}${b.delta}</b>` : ""}</div></td>
<td style="padding-right:26px"><div style="font-size:28px;font-weight:700;color:#15130F;font-family:'Space Grotesk',Arial,sans-serif">${b.visits}</div><div style="font-size:12px;color:#6C695F">website visits</div></td>
<td><div style="font-size:28px;font-weight:700;color:#D4500F;font-family:'Space Grotesk',Arial,sans-serif">${b.ai}</div><div style="font-size:12px;color:#6C695F">sent by AI</div></td>
</tr></table>
${b.items
  .slice(0, 4)
  .map((i) => `<div style="margin-top:8px;font-size:14px;line-height:1.5;color:#3D3A33"><span style="color:${mark[i.tone][1]};font-size:11px">${mark[i.tone][0]}</span>&nbsp; ${esc(i.title)}</div>`)
  .join("")}
</td></tr></table>`,
    )
    .join("");
  const body = `${h1("Your week in AI search")}
${p("Here&rsquo;s what changed for your business this week: how AI assistants talk about you, and who visited your website.")}
${blocks}
<div style="margin:22px 0 6px">${btn(w.url, "Open your dashboard")}</div>`;
  const text = `Your week in AI search\n\n${w.businesses
    .map((b) => `${b.name}\nAI visibility: ${b.score ?? "-"}/100${b.delta ? ` (${b.delta > 0 ? "+" : ""}${b.delta})` : ""}\nWebsite visits: ${b.visits} (${b.ai} sent by AI)\n${b.items.slice(0, 4).map((i) => `- ${i.title}`).join("\n")}`)
    .join("\n\n")}\n\nOpen your dashboard: ${w.url}\n`;
  const first = w.businesses[0];
  return {
    subject: first ? `Your week: ${first.name}${first.ai ? `, ${first.ai} visits from AI` : first.delta ? `, visibility ${first.delta > 0 ? "up" : "down"} ${Math.abs(first.delta)}` : ""}` : "Your week in AI search",
    html: layout({ site: w.site, preheader: first ? `${first.visits} website visits, ${first.ai} sent by AI assistants.` : "Your weekly report", body, footer: "You get this weekly report because you have a Visibloom plan. It covers the last 7 days." }),
    text,
  };
}

/* ------------------------------------------------------------ daily "done for you" email (Pro and up) */

export function goalEmail(o: { site: string; url: string; business: string; done: string[] }) {
  const list = o.done
    .slice(0, 12)
    .map((d) => `<div style="margin:0 0 10px;font-size:15px;line-height:1.5;color:#3D3A33"><span style="color:#2E9E6B;font-weight:700">&#10003;</span>&nbsp; ${esc(d)}</div>`)
    .join("");
  const n = o.done.length;
  const body = `${h1(`Done for you today: ${esc(o.business)}`)}
${p(`Here&rsquo;s what Visibloom did for you today. New pages wait for your approval before anything goes live, so take a quick look.`)}
<div style="margin:0 0 18px;padding:18px 20px;background:#FBF7F2;border-radius:18px">${list}</div>
<div style="margin:22px 0 6px">${btn(o.url, "Review your pages")}</div>`;
  return {
    subject: `Done for you: ${n} update${n > 1 ? "s" : ""} for ${o.business}`,
    html: layout({ site: o.site, preheader: o.done[0] ?? "Today's progress", body, footer: "You get this email on days Visibloom finishes work on your website. Your plan includes it." }),
    text: `Done for you today: ${o.business}\n\n${o.done.map((d) => `- ${d}`).join("\n")}\n\nSee it on your dashboard: ${o.url}\n`,
  };
}

/* ------------------------------------------------------------ sign-in emails (Supabase auth hook) */

export type AuthAction = "magiclink" | "signup" | "invite" | "recovery" | "email_change" | "reauthentication";

const AUTH_COPY: Record<AuthAction, { subject: string; title: string; lead: string; button: string }> = {
  magiclink: { subject: "Your Visibloom sign-in link", title: "Sign in to Visibloom", lead: "Tap the button to sign in. No password needed.", button: "Sign in to Visibloom" },
  signup: { subject: "Welcome to Visibloom: confirm your email", title: "Welcome to Visibloom", lead: "Confirm your email and you&rsquo;re in. Your dashboard is ready.", button: "Confirm and sign in" },
  invite: { subject: "You’re invited to Visibloom", title: "You&rsquo;re invited", lead: "You&rsquo;ve been invited to a team on Visibloom. Tap the button to accept and sign in.", button: "Accept the invite" },
  recovery: { subject: "Your Visibloom sign-in link", title: "Get back into Visibloom", lead: "Tap the button to sign in to your account.", button: "Sign in to Visibloom" },
  email_change: { subject: "Confirm your new email for Visibloom", title: "Confirm your new email", lead: "Tap the button to confirm this is the email you want to use for Visibloom.", button: "Confirm email" },
  reauthentication: { subject: "Your Visibloom confirmation code", title: "Your confirmation code", lead: "Enter this code to confirm it&rsquo;s you.", button: "" },
};

export function authEmail(o: { site: string; action: AuthAction; url?: string; code?: string }) {
  const c = AUTH_COPY[o.action];
  const codeBox = o.code
    ? `<div style="margin:6px 0 20px;padding:16px;background:#FBF7F2;border-radius:14px;text-align:center;font-family:'Space Grotesk',Arial,sans-serif;font-size:30px;font-weight:700;letter-spacing:8px;color:#15130F">${esc(o.code)}</div>`
    : "";
  const body = `
${h1(c.title)}
${p(c.lead)}
${o.url ? `<div style="margin:22px 0 22px">${btn(o.url, c.button)}</div>` : codeBox}
${p(`<span style="font-size:13px;color:#8A867C">This ${o.url ? "link" : "code"} works once and expires in an hour. If you didn&rsquo;t ask for it, you can ignore this email: nothing changes.</span>`)}
${o.url ? p(`<span style="font-size:12px;color:#8A867C">Button not working? Copy this link into your browser:<br><a href="${o.url}" style="color:#D4500F;word-break:break-all">${esc(o.url)}</a></span>`) : ""}`;
  const text = `${c.title.replace(/&rsquo;/g, "’")}

${c.lead.replace(/&rsquo;/g, "’")}

${o.url ? `${c.button}: ${o.url}` : `Code: ${o.code}`}

This ${o.url ? "link" : "code"} works once and expires in an hour. If you didn't ask for it, ignore this email.
— Visibloom`;
  return {
    subject: c.subject,
    html: layout({ site: o.site, preheader: c.lead.replace(/&rsquo;/g, "’"), body, footer: "Visibloom helps local businesses get recommended by AI. You&rsquo;re getting this because someone entered this email on Visibloom." }),
    text,
  };
}

export type GeoReportEmail = {
  site: string;
  url: string;
  brand: string;
  prompts: string[];
  visibility: number;
  mention: number; // 0–1
  valid: number;
  leader?: string;
  opportunity: string;
};

/** GEO Rank Tracker: the report link, sent when the analysis finishes. */
export function geoReportEmail(r: GeoReportEmail) {
  const pct = Math.round(r.mention * 100);
  const list = r.prompts.slice(0, 5).map((q) => `<li style="margin:0 0 6px">${esc(q)}</li>`).join("");
  const body = `
${h1("Your AI search visibility report is ready")}
${p(`We asked AI engines the prompts you chose for <b>${esc(r.brand)}</b> and read every answer.`)}
<ul style="margin:0 0 18px;padding-left:20px;font-size:14px;line-height:1.5;color:#3D3A33">${list}</ul>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px;background:#FBF7F2;border-radius:18px"><tr>
<td style="padding:22px 24px" width="50%"><div style="font-family:'Space Grotesk',Arial,sans-serif;font-size:48px;font-weight:700;line-height:1;color:#15130F">${r.visibility}<span style="font-size:18px;color:#8A867C">/100</span></div><div style="margin-top:8px;font-size:13px;color:#6C695F">AI visibility score</div></td>
<td style="padding:22px 24px;font-size:14px;line-height:1.6;color:#3D3A33" width="50%">Named in <b>${pct}%</b> of ${r.valid} answers.${r.leader ? `<br>Most named instead: <b>${esc(r.leader)}</b>.` : ""}</td>
</tr></table>
${p(`<b>Biggest opportunity:</b> ${esc(r.opportunity)}`)}
<div style="margin:24px 0 6px">${btn(r.url, "Open my report")}</div>
${p(`<span style="font-size:13px;color:#8A867C">Measured through each provider&rsquo;s API at one point in time. AI answers change, so treat it as a snapshot. Your report stays at this link for 90 days.</span>`)}`;
  const text = `Your AI search visibility report is ready

${r.brand}: AI visibility score ${r.visibility}/100. Named in ${pct}% of ${r.valid} answers.${r.leader ? `\nMost named instead: ${r.leader}.` : ""}

Prompts checked:
${r.prompts.slice(0, 5).map((q) => `- ${q}`).join("\n")}

Biggest opportunity: ${r.opportunity}

Open your report: ${r.url}
`;
  return {
    subject: `Your AI search visibility report is ready: ${r.brand}`,
    html: layout({ site: r.site, preheader: `Visibility ${r.visibility}/100. Named in ${pct}% of AI answers.`, body, footer: "You’re getting this because you ran the free GEO Rank Tracker on Visibloom." }),
    text,
  };
}

/* ------------------------------------------------------------ billing */

export function trialEndingEmail(o: { site: string; plan: string; amount: string; per: string; date: string }) {
  const body = `${h1("Your free trial ends soon")}
${p(`Your Visibloom ${esc(o.plan)} trial ends on <b>${esc(o.date)}</b>. If you keep it, your plan starts automatically and your card is charged <b>${esc(o.amount)} ${esc(o.per)}</b>, renewing until you cancel.`)}
${p("Not for you? Cancel in one click from Billing in your dashboard before the trial ends and you won&rsquo;t be charged.")}
<div style="margin:22px 0 6px">${btn(`${o.site}/dashboard?view=billing`, "Manage my plan")}</div>`;
  return {
    subject: `Your Visibloom trial ends on ${o.date}`,
    html: layout({ site: o.site, preheader: `Your trial ends on ${o.date}. Cancel any time before then and you won't be charged.`, body, footer: "You get this email because you started a Visibloom free trial." }),
    text: `Your Visibloom ${o.plan} trial ends on ${o.date}. If you keep it, your card is charged ${o.amount} ${o.per}, renewing until you cancel.\nCancel any time before then from Billing in your dashboard: ${o.site}/dashboard?view=billing\n`,
  };
}
