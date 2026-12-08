"use client";

import type { ScoreProbability } from "@/types/football";

interface ScoreMatrixProps {
  matrix: ScoreProbability[];
  opponentShort: string;
}

export function ScoreMatrix({ matrix, opponentShort }: ScoreMatrixProps) {
  const maxGoals = 4;
  const lookup = new Map<string, number>();
  let maxProb = 0.01;

  for (const cell of matrix) {
    if (cell.homeGoals <= maxGoals && cell.awayGoals <= maxGoals) {
      lookup.set(`${cell.homeGoals}-${cell.awayGoals}`, cell.probability);
      if (cell.probability > maxProb) maxProb = cell.probability;
    }
  }

  const range = [0, 1, 2, 3, 4];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
      <div className="mb-3">
        <h4 className="text-sm font-semibold text-white">Matriz de Placares Prováveis</h4>
        <p className="text-xs text-slate-400">
          Linhas: Gols do Liverpool • Colunas: Gols de {opponentShort}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1.5 text-center text-xs">
          <thead>
            <tr>
              <th className="p-1 text-[11px] font-medium text-slate-500">LIV \ {opponentShort}</th>
              {range.map((oppG) => (
                <th key={oppG} className="p-1 font-semibold text-slate-300">
                  {oppG}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {range.map((livG) => (
              <tr key={livG}>
                <td className="p-1 font-semibold text-slate-300">{livG}</td>
                {range.map((oppG) => {
                  const p = lookup.get(`${livG}-${oppG}`) ?? 0;
                  const intensity = Math.min(1, p / maxProb);
                  const isWin = livG > oppG;
                  const isDraw = livG === oppG;
                  const bg = isWin
                    ? `rgba(16, 185, 129, ${0.08 + intensity * 0.45})`
                    : isDraw
                    ? `rgba(245, 158, 11, ${0.08 + intensity * 0.42})`
                    : `rgba(239, 68, 68, ${0.08 + intensity * 0.42})`;
                  return (
                    <td
                      key={oppG}
                      style={{ backgroundColor: bg }}
                      className="rounded-lg border border-white/5 px-2 py-2.5 font-mono text-white"
                    >
                      {p.toFixed(1)}%
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
