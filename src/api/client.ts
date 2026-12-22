import createClient from "openapi-fetch";
import type { components, paths } from "./schema";
type Schema = components["schemas"];
export type Result = Schema["Result"];
export type Question = Schema["View"];
export type Settings = Schema["Settings"];
export type Kind = Schema["Kind"];
export type Progress = Schema["Progress"];

export const apiOrigin = import.meta.env.VITE_API_ORIGIN || "";
const client = createClient<paths>({
  baseUrl: apiOrigin + "/api/v1",
  credentials: "include",
  fetch: (request) => fetch(request, {
    signal: AbortSignal.timeout(request.url.endsWith("/bootstrap") ? 30000 : 90000),
  }),
});
let csrf = "";
let lastResponse = 0;
let accountEmail: string | undefined;
export class SessionChanged extends Error {
  constructor() {
    super("Your session changed. Refresh to continue.");
  }
}
let pending: Promise<Schema["Bootstrap"]> | undefined;
function bootstrap() {
  return pending ??= client.GET("/bootstrap").then(({ data }) => {
    csrf = data!.csrf;
    accountEmail = data!.settings?.email;
    return data!;
  }).finally(() => { pending = undefined; });
}
client.use({
  async onRequest({ request }) {
    if (request.method === "GET") return;
    // An idle tab can outlive the server's in-memory session. Refresh the
    // token on demand, without sending keep-alive traffic or replaying writes.
    if (!csrf || pending || Date.now() - lastResponse > 60_000) {
      const previous = accountEmail;
      await bootstrap();
      if (previous !== accountEmail) throw new SessionChanged();
    }
    request.headers.set("X-CSRF-TOKEN", csrf);
  },
  async onResponse({ response }) {
    if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
      lastResponse = Date.now();
      return response;
    }
    if (response.status === 403) csrf = "";
    const error = await response
      .clone()
      .json()
      .catch(() => null);
    if (accountEmail && (error?.title === "Sign in required" || response.status === 403))
      throw new SessionChanged();
    const fallback =
      response.status === 401
        ? "Sign in again to continue."
        : "Can’t reach the practice service. Please try again.";
    throw new Error(error?.detail || error?.title || fallback);
  },
  onError() {
    throw Error("Connection lost. Check your network and try again.");
  },
});
export const api = {
  bootstrap,
  async authenticate(signup: boolean, body: Schema["Credentials"]) {
    await client.POST(signup ? "/auth/signup" : "/auth/signin", { body });
    return api.bootstrap();
  },
  async logout() {
    await client.POST("/auth/logout");
    return api.bootstrap();
  },
  async forgot(email: string) {
    await client.POST("/auth/forgot", { body: { email } });
  },
  async reset(token: string, password: string) {
    await client.POST("/auth/reset", { body: { token, password } });
  },
  async password(current: string, password: string) {
    await client.POST("/password", { body: { current, password } });
  },
  async save(body: Settings) {
    return (await client.PUT("/settings", { body })).data!;
  },
  async progress() {
    return (await client.GET("/progress")).data!;
  },
  async start(track: string, kind: Kind) {
    if (kind === "preview") return (await client.POST("/preview", { body: { track, kind } })).data!;
    const session =
      kind === "placement"
        ? await client.POST("/placement")
        : await client.POST("/sessions", { body: { track, kind } });
    return api.next(session.data!.id, false);
  },
  async next(id: string, preview: boolean) {
    return preview
      ? (await client.GET("/preview/next")).data!
      : (await client.GET("/sessions/{id}/next", { params: { path: { id } } })).data!;
  },
  async action(q: Question, hint: boolean, preview: boolean) {
    const question = q.questionId;
    if (preview)
      return (await client.POST("/preview/action", { params: { query: { question, hint } } }))
        .data!;
    return (
      await client.POST(hint ? "/sessions/{id}/hint" : "/sessions/{id}/play", {
        params: { path: { id: q.sessionId }, query: { question } },
      })
    ).data!;
  },
  async submit(q: Question, answers: string[], responseMs: number, preview: boolean) {
    const body = { questionId: q.questionId, answers, responseMs };
    if (preview) return (await client.POST("/preview/submit", { body })).data!;
    return (
      await client.POST("/attempts", {
        body,
        params: { query: { session: q.sessionId }, header: { "Idempotency-Key": q.questionId } },
      })
    ).data!;
  },
  async summary(id: string) {
    return (await client.GET("/sessions/{id}/summary", { params: { path: { id } } })).data!;
  },
  async abandon(id: string) {
    await client.POST("/sessions/{id}/abandon", { params: { path: { id } } });
  },
};
