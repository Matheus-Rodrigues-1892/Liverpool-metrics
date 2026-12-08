import { NextResponse } from "next/server";
import { execFile } from "child_process";
import path from "path";
import { promisify } from "util";
import { loadLiverpoolDataset } from "@/lib/data/loader";

const execFileAsync = promisify(execFile);

let lastSyncRunMs = 0;
let isSyncing = false;

export const dynamic = "force-dynamic";

export async function POST() {
  const now = Date.now();
  if (isSyncing) {
    return NextResponse.json(
      { error: "Sincronização já está em andamento." },
      { status: 429 }
    );
  }
  if (now - lastSyncRunMs < 30_000) {
    return NextResponse.json(
      { error: "Aguarde alguns segundos antes de sincronizar novamente." },
      { status: 429 }
    );
  }

  isSyncing = true;
  lastSyncRunMs = now;
  try {
    const scriptPath = path.join(process.cwd(), "scripts", "sync_data.py");
    const { stdout, stderr } = await execFileAsync("python", [scriptPath], {
      cwd: process.cwd(),
      timeout: 45_000,
    });
    const dataset = loadLiverpoolDataset();
    return NextResponse.json({
      ok: true,
      log: stdout.trim(),
      warnings: stderr.trim() || undefined,
      dataset,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha ao executar sincronização";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    isSyncing = false;
  }
}
