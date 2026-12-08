import fs from "fs";
import path from "path";
import type { LiverpoolDataset, PlayerSeasonStats } from "@/types/football";

const DATA_PATH = path.join(process.cwd(), "data", "liverpool_26_27.json");

function normalizePlayer(p: PlayerSeasonStats): PlayerSeasonStats {
  const mins = Math.max(1, p.minutes || 1);
  const p90 = mins / 90;
  const kp = p.keyPasses ?? 0;
  const pp = p.progressivePasses ?? 0;
  const shotCreatingPasses = p.shotCreatingPasses ?? Math.max(kp, Math.round(kp * 1.45 + pp * 0.24));
  const shotCreatingActions =
    p.shotCreatingActions ?? Math.max(shotCreatingPasses, Math.round(shotCreatingPasses + (p.shots ?? 0) * 0.18));

  return {
    ...p,
    pressingIndex: p.pressingIndex ?? (p.sector === "GOL" ? 14 : p.sector === "DEF" ? 54 : 72),
    pressuresPer90: p.pressuresPer90 ?? (p.sector === "GOL" ? 1.8 : 18.5),
    pressureSuccessPct: p.pressureSuccessPct ?? 31.5,
    shotCreatingPasses,
    shotCreatingActions,
    scaPer90: p.scaPer90 ?? Number((shotCreatingActions / Math.max(0.5, p90)).toFixed(2)),
    goalCreatingActions: p.goalCreatingActions ?? Math.max(p.assists ?? 0, Math.round((p.assists ?? 0) * 1.3)),
  };
}

export function loadLiverpoolDataset(): LiverpoolDataset {
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(
      `Snapshot de dados não encontrado em ${DATA_PATH}. Execute "npm run sync-data" primeiro.`
    );
  }
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const parsed = JSON.parse(raw) as LiverpoolDataset;
  return {
    ...parsed,
    players: (parsed.players ?? []).map(normalizePlayer),
  };
}
