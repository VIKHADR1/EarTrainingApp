import { spawn, spawnSync } from "node:child_process";
import { readFileSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";

const win = process.platform === "win32";
const env = { ...process.env };
delete env.NO_COLOR;
delete env.FORCE_COLOR;
const run = (exe, args, options = {}) => {
  const result = spawnSync(exe, args, { env, stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(exe + " failed");
};
const node = (script, ...args) => run(process.execPath, ["node_modules/" + script, ...args]);
const local = Boolean(env.TEST_DATABASE_URL);
if (local && !env.TEST_DATABASE_URL.endsWith("_test"))
  throw Error("Use a separate database ending in _test");
mkdirSync(".cache", { recursive: true });
node("openapi-typescript/bin/cli.js", "backend/openapi.yaml", "-o", ".cache/schema.ts");
const schema = (path) => readFileSync(path, "utf8").replaceAll("\r", "");
if (schema("src/api/schema.ts") !== schema(".cache/schema.ts"))
  throw Error("Run pnpm api to refresh the contract");
node("oxlint/bin/oxlint", "src", "tests");
node("typescript/bin/tsc", "--noEmit");
node("vitest/vitest.mjs", "run", "src");
node("vite/bin/vite.js", "build");
const args = ["-B", "-ntp", "-f", "backend/pom.xml", "verify"];
if (env.MAVEN_REPO) args.push("-Dmaven.repo.local=" + env.MAVEN_REPO);
if (env.MAVEN_OFFLINE) args.push("-o");
if (win) run("cmd.exe", ["/d", "/c", "mvn.cmd", ...args]);
else run("mvn", args);
const processes = [];
const start = (exe, args, extra = {}) => {
  const proc = spawn(exe, args, { stdio: "inherit", env: { ...env, ...extra } });
  processes.push(proc);
};
const project = "aural-test-" + randomUUID().slice(0, 8);
const compose = ["compose", "--project-name", project];
const base = "http://127.0.0.1:18443";
try {
  if (local) {
    const java = env.JAVA_HOME ? resolve(env.JAVA_HOME, "bin", win ? "java.exe" : "java") : "java";
    start(
      java,
      [
        "-jar",
        "backend/target/aural-1.0.0.jar",
        "--server.port=18080",
        "--server.address=127.0.0.1",
      ],
      { DATABASE_URL: env.TEST_DATABASE_URL, COOKIE_SECURE: "false", AURAL_SIGNUP_ENABLED: "true" },
    );
    start(
      process.execPath,
      ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", "18443"],
      { API_ORIGIN: "http://127.0.0.1:18080" },
    );
  } else {
    Object.assign(env, {
      DATABASE_PASSWORD: randomUUID(),
      HTTP_BIND: "127.0.0.1:18443",
      HTTPS_BIND: "127.0.0.1:18444",
      SITE: ":80",
      COOKIE_SECURE: "false",
      AURAL_SIGNUP_ENABLED: "true",
    });
    run("docker", [...compose, "up", "--build", "-d"]);
  }
  for (let attempt = 0; attempt <= 90; attempt++) {
    if (attempt === 90 || processes.some((p) => p.exitCode !== null))
      throw Error("Practice service failed to start");
    try {
      const origin = local ? "http://127.0.0.1:18080" : base;
      if ((await fetch(origin + "/api/v1/health")).ok) break;
    } catch {}
    await wait(1000);
  }
  env.BASE_URL = base;
  node("@playwright/test/cli.js", "test");
} finally {
  for (const p of processes) p.kill();
  // Only disposable volumes belonging to this randomly named verification project.
  if (!local) run("docker", [...compose, "down", "--volumes"]);
}
