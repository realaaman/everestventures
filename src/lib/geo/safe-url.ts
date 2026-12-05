import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

// We fetch websites that strangers type in. Refuse hosts that resolve to private,
// loopback, link-local or metadata addresses, so the tracker can't be used to
// reach internal services.

function privateV4(ip: string) {
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}

function privateV6(ip: string) {
  const x = ip.toLowerCase();
  if (x === "::" || x === "::1") return true;
  if (x.startsWith("::ffff:")) return privateV4(x.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(x);
}

export const isPrivateAddress = (ip: string) => (isIP(ip) === 4 ? privateV4(ip) : isIP(ip) === 6 ? privateV6(ip) : true);

/** True when the domain is a public hostname that resolves only to public addresses. */
export async function isSafeHost(domain: string): Promise<boolean> {
  const host = domain.toLowerCase().replace(/^https?:\/\//, "").split(/[/:?#]/)[0];
  if (!host || !host.includes(".") || isIP(host) || /(^|\.)(localhost|local|internal|lan|home|corp)$/.test(host)) return false;
  try {
    const addrs = await lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateAddress(a.address));
  } catch {
    return false;
  }
}
