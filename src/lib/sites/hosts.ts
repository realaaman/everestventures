// Which site (if any) a request's host belongs to. Pure, so the proxy and tests share it.

export type HostEnv = {
  sitesRoot?: string;      // e.g. "visibloom.site": <slug>.visibloom.site serves that business's site
  appHosts?: string[];     // hosts that are the Visibloom app itself
  customDomains?: boolean; // serve other hosts as businesses' own domains
};

const clean = (h: string) => h.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");

export function isAppHost(host: string, env: HostEnv) {
  const h = clean(host);
  return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".vercel.app") || h.endsWith(".localhost") || (env.appHosts ?? []).map(clean).includes(h);
}

/** "root" = the sites root domain itself; a string = the site key (slug or custom domain); null = the app. */
export function siteKeyForHost(host: string | null, env: HostEnv): string | "root" | null {
  if (!host) return null;
  const h = clean(host);
  const root = env.sitesRoot ? clean(env.sitesRoot) : "";
  if (root) {
    if (h === root || h === `www.${root}`) return "root";
    if (h.endsWith(`.${root}`)) {
      const sub = h.slice(0, -(root.length + 1));
      return sub && !sub.includes(".") ? sub : null;
    }
  }
  if (isAppHost(h, env)) return null;
  return env.customDomains ? h.replace(/^www\./, "") : null;
}

export function hostEnv(): HostEnv {
  const hostOf = (u?: string) => {
    try {
      return u ? new URL(u.startsWith("http") ? u : `https://${u}`).hostname : undefined;
    } catch {
      return undefined;
    }
  };
  return {
    sitesRoot: process.env.SITES_ROOT_DOMAIN || undefined,
    appHosts: [
      hostOf(process.env.NEXT_PUBLIC_SITE_URL),
      hostOf(process.env.VERCEL_PROJECT_PRODUCTION_URL),
      hostOf(process.env.VERCEL_URL),
      ...(process.env.APP_HOSTS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    ].filter(Boolean) as string[],
    customDomains: Boolean(process.env.VERCEL_API_TOKEN && process.env.VERCEL_PROJECT_ID),
  };
}
