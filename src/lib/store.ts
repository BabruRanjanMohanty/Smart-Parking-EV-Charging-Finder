import fs from "fs";
import os from "os";
import path from "path";
import { INITIAL_DATABASE } from "./seedData";
import { CityDatabase } from "@/types";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_PATH = path.join(LOCAL_DATA_DIR, "db.json");
const TMP_DB_PATH = path.join(os.tmpdir(), "voltpark-db.json");

declare global {
  var __voltparkDbCache: CityDatabase | undefined;
}

function getWritableDbPath(): string {
  if (process.env.VERCEL === "1" || process.env.VERCEL_ENV) {
    return TMP_DB_PATH;
  }
  return LOCAL_DB_PATH;
}

export function readDatabase(): CityDatabase {
  const dbPath = getWritableDbPath();
  try {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(dbPath)) {
      const initial =
        globalThis.__voltparkDbCache ?? structuredClone(INITIAL_DATABASE);
      fs.writeFileSync(dbPath, JSON.stringify(initial, null, 2), "utf-8");
      globalThis.__voltparkDbCache = initial;
      return structuredClone(initial);
    }
    const raw = fs.readFileSync(dbPath, "utf-8");
    const parsed = JSON.parse(raw) as CityDatabase;
    globalThis.__voltparkDbCache = parsed;
    return parsed;
  } catch {
    if (!globalThis.__voltparkDbCache) {
      globalThis.__voltparkDbCache = structuredClone(INITIAL_DATABASE);
    }
    return structuredClone(globalThis.__voltparkDbCache);
  }
}

export function writeDatabase(db: CityDatabase): void {
  globalThis.__voltparkDbCache = structuredClone(db);
  const dbPath = getWritableDbPath();
  try {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    // Fallback to /tmp if cwd is read-only
    try {
      fs.writeFileSync(TMP_DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    } catch {
      console.error("Failed to persist database:", err);
    }
  }
}
