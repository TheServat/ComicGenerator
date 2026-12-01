import * as fs from "fs";
import * as path from "path";

/** Reads and parses a JSON file safely, returning `fallback` on missing or invalid data. */
export function readJsonSafe<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
  } catch {
    return fallback;
  }
}

/** Ensures parent directory exists and writes formatted JSON with UTF-8 encoding. */
export function writeJsonPretty(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

/**
 * Resolves `relativePath` inside `baseDir` and returns `null` if traversal escapes `baseDir`.
 */
export function resolveSafePath(baseDir: string, relativePath: string): string | null {
  const root = path.resolve(baseDir);
  const cleaned = String(relativePath || "").replace(/^[/\\]+/, "");
  const resolved = path.resolve(root, cleaned);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return null;
  }
  return resolved;
}

/**
 * Creates a timestamped copy under `.backups/` while throttling burst saves
 * and keeping only the `maxKeep` newest snapshots.
 */
export function backupFile(filePath: string, minIntervalMs = 60_000, maxKeep = 15): void {
  if (!fs.existsSync(filePath)) return;
  const dir = path.dirname(filePath);
  const base = path.basename(filePath);
  const backupsDir = path.join(dir, ".backups");
  fs.mkdirSync(backupsDir, { recursive: true });

  const existing = fs
    .readdirSync(backupsDir)
    .filter((f) => f.startsWith(`${base}.`) && f.endsWith(".bak"))
    .sort()
    .reverse();

  if (existing.length > 0 && minIntervalMs > 0) {
    try {
      const latestStat = fs.statSync(path.join(backupsDir, existing[0]));
      if (Date.now() - latestStat.mtimeMs < minIntervalMs) {
        return;
      }
    } catch {
      // Ignore stat error and proceed to create backup
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.copyFileSync(filePath, path.join(backupsDir, `${base}.${stamp}.bak`));

  for (const old of existing.slice(Math.max(0, maxKeep - 1))) {
    fs.rmSync(path.join(backupsDir, old), { force: true });
  }
}

/** Archives an existing panel image under `panels/.history/` before overwriting it. */
export function archiveExistingPanel(panelsDir: string, fileName: string): string | null {
  const src = path.join(panelsDir, fileName);
  if (!fs.existsSync(src)) return null;
  const historyDir = path.join(panelsDir, ".history");
  fs.mkdirSync(historyDir, { recursive: true });
  const ext = path.extname(fileName);
  const stem = path.basename(fileName, ext);
  const versionName = `${stem}.v${Date.now()}${ext}`;
  fs.copyFileSync(src, path.join(historyDir, versionName));
  return versionName;
}

/** Decodes a raw or data-URL base64 payload into a Buffer. */
export function decodeBase64Payload(raw: string): Buffer {
  const cleaned = String(raw || "").replace(/^data:[^;]+;base64,/, "");
  if (!cleaned) throw new Error("Empty base64 payload");
  return Buffer.from(cleaned, "base64");
}

/** Recursively collects all file paths under `dir`. */
export function walkFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}
