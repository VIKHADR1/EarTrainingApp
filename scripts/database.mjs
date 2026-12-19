import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

function run(name, args) {
  const result = spawnSync(name, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(name + " failed");
}
const [action, path, target] = process.argv.slice(2);
if (action === "backup" && path && !existsSync(path)) {
  run("pg_dump", [
    "--format=custom",
    "--no-owner",
    "--no-acl",
    "--file",
    path,
    process.env.PGDATABASE || "aural",
  ]);
  run("pg_restore", ["--list", path]);
} else if (action === "restore" && existsSync(path) && /^aural_restore_[a-z0-9_]+$/.test(target)) {
  // createdb must succeed, so an existing database can never be overwritten.
  run("createdb", ["--template=template0", target]);
  run("pg_restore", [
    "--exit-on-error",
    "--single-transaction",
    "--no-owner",
    "--no-acl",
    "--dbname",
    target,
    path,
  ]);
  run("psql", [
    "--dbname",
    target,
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    "select count(*) as migrations from flyway_schema_history where success",
    "-c",
    "select count(*) as attempts from attempt",
  ]);
} else {
  throw Error("Use backup NEW.dump or restore EXISTING.dump aural_restore_NEWNAME");
}
