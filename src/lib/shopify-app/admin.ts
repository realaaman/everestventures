import "server-only";
import { IntegrationError, readJson, safeFetch } from "@/lib/integrations/http";
import { SHOPIFY_API_VERSION } from "./config";

/** One Admin GraphQL call for a store. Throws IntegrationError with Shopify's reason on failure. */
export async function adminGraphql<T>(shop: string, token: string, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await safeFetch(`https://${shop}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "X-Shopify-Access-Token": token, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await readJson<{ data?: T; errors?: { message: string }[] | string }>(res);
  if (res.status === 401) throw new IntegrationError("The store needs to reinstall Visibloom.");
  const errs = body?.errors;
  if (!res.ok || !body?.data || (Array.isArray(errs) && errs.length)) {
    const reason = Array.isArray(errs) ? errs[0]?.message : typeof errs === "string" ? errs : body ? JSON.stringify(body).slice(0, 200) : "no reply";
    throw new IntegrationError(`Shopify didn’t answer (status ${res.status}): ${reason}`);
  }
  return body.data;
}
