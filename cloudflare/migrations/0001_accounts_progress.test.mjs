import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("./0001_accounts_progress.sql", import.meta.url), "utf8");

test("D1 baseline schema applies idempotently and creates account tables and indexes", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(migration);
  db.exec(migration);
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name);
  for (const name of ["users", "sessions", "progress", "account_login_attempts"]) assert.ok(tables.includes(name));
  const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(row => row.name);
  for (const name of ["idx_sessions_user_id", "idx_sessions_expires_at", "idx_login_attempts_ip_time", "idx_login_attempts_email_time"]) assert.ok(indexes.includes(name));
  db.close();
});

test("schema enforces allowed roles, unique email and user-owned child records", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(migration);
  const insertUser = db.prepare("INSERT INTO users(id,email,password_hash,salt,role,active,created_at) VALUES(?,?,?,?,?,1,?)");
  insertUser.run("u1", "student@example.test", "hash", "salt", "student", 1);
  assert.throws(() => insertUser.run("u2", "STUDENT@example.test", "hash", "salt", "student", 1));
  assert.throws(() => insertUser.run("u3", "badrole@example.test", "hash", "salt", "owner", 1));
  db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)").run("token-hash", "u1", 500, 1);
  db.prepare("INSERT INTO progress(user_id,progress_json,updated_at) VALUES(?,?,?)").run("u1", '{"passed":{},"scores":{},"courseProgress":{}}', 1);
  db.prepare("DELETE FROM users WHERE id=?").run("u1");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM progress").get().n, 0);
  db.close();
});
