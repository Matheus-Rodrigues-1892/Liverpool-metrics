"use client";

import type { TeamMatchStats } from "@/types/football";

interface MatchHistoryTableProps {
  matches: TeamMatchStats[];
}

const RESULT_STYLE: Record<TeamMatchStats["result"], string> = {
  W: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  D: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  L: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export function MatchHistoryTable({ matches }: MatchHistoryTableProps) {
  const sorted = [...matches].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">Jogos Disputados — 2026/27</h3>
          <p className="text-xs text-slate-400">
            Histórico detalhado com xG, xGA, grandes chances, posse e distância percorrida
          </p>
        </div>
        <span className="text-xs text-slate-400">{sorted.length} partidas</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
              <th className="py-3 pr-3">Data</th>
              <th className="py-3 pr-3">Comp.</th>
              <th className="py-3 pr-3">Confronto</th>
              <th className="py-3 pr-3 text-center">Placar</th>
              <th className="py-3 pr-3 text-right">xG</th>
              <th className="py-3 pr-3 text-right">xGA</th>
              <th className="py-3 pr-3 text-right">Chances</th>
              <th className="py-3 pr-3 text-right">Posse</th>
              <th className="py-3 pr-3 text-right">PPDA</th>
              <th className="py-3 text-right">Distância</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {sorted.map((m) => (
              <tr key={m.matchId} className="transition-colors hover:bg-white/[0.03]">
                <td className="py-3 pr-3 text-xs text-slate-400">{m.date}</td>
                <td className="py-3 pr-3">
                  <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs font-medium text-slate-300">
                    {m.competition}
                  </span>
                </td>
                <td className="py-3 pr-3 font-medium text-white">
                  <span className="mr-1.5 text-xs text-slate-400">
                    {m.venue === "HOME" ? "vs" : "@"}
                  </span>
                  {m.opponent}
                </td>
                <td className="py-3 pr-3 text-center">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      RESULT_STYLE[m.result]
                    }`}
                  >
                    {m.goalsFor} - {m.goalsAgainst}
                  </span>
                </td>
                <td className="py-3 pr-3 text-right font-mono text-emerald-300">
                  {m.xgFor.toFixed(2)}
                </td>
                <td className="py-3 pr-3 text-right font-mono text-amber-300">
                  {m.xgAgainst.toFixed(2)}
                </td>
                <td className="py-3 pr-3 text-right text-slate-200">
                  {m.bigChancesCreated}{" "}
                  <span className="text-xs text-slate-500">/ {m.bigChancesConceded}</span>
                </td>
                <td className="py-3 pr-3 text-right text-slate-300">{m.possessionPct}%</td>
                <td className="py-3 pr-3 text-right font-mono text-slate-300">{m.ppda.toFixed(1)}</td>
                <td className="py-3 text-right font-mono text-cyan-300">
                  {m.distanceCoveredKm.toFixed(1)} km
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
