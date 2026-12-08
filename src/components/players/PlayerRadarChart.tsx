"use client";

import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { PlayerSeasonStats } from "@/types/football";

interface PlayerRadarChartProps {
  player: PlayerSeasonStats;
  squad: PlayerSeasonStats[];
}

export function PlayerRadarChart({ player, squad }: PlayerRadarChartProps) {
  const peers = squad.filter((p) => p.sector === player.sector && p.minutes >= 180);
  const pool = peers.length >= 2 ? peers : squad.filter((p) => p.minutes >= 180);

  const per90 = (val: number, mins: number) => (mins > 0 ? (val / mins) * 90 : 0);

  const normalize = (val: number, maxVal: number) =>
    Math.min(100, Math.round((val / Math.max(0.01, maxVal)) * 100));

  const maxOf = (fn: (p: PlayerSeasonStats) => number) =>
    Math.max(0.1, ...pool.map(fn), fn(player));

  const avgOf = (fn: (p: PlayerSeasonStats) => number) =>
    pool.length ? pool.reduce((s, p) => s + fn(p), 0) / pool.length : fn(player);

  const metrics = [
    {
      axis: "xG/90",
      fn: (p: PlayerSeasonStats) => per90(p.xg, p.minutes),
    },
    {
      axis: "Ações Chute (SCA)",
      fn: (p: PlayerSeasonStats) => p.scaPer90,
    },
    {
      axis: "Passes Chave/90",
      fn: (p: PlayerSeasonStats) => per90(p.keyPasses, p.minutes),
    },
    {
      axis: "Índice Pressão",
      fn: (p: PlayerSeasonStats) => p.pressingIndex,
    },
    {
      axis: "Passes Prog./90",
      fn: (p: PlayerSeasonStats) => per90(p.progressivePasses, p.minutes),
    },
    {
      axis: "Ações Def./90",
      fn: (p: PlayerSeasonStats) => per90(p.tacklesAndInterceptions, p.minutes),
    },
  ];

  const chartData = metrics.map((m) => {
    const mx = maxOf(m.fn);
    return {
      axis: m.axis,
      Jogador: normalize(m.fn(player), mx),
      MediaSetor: normalize(avgOf(m.fn), mx),
    };
  });

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-white">Perfil Tático & Pressão (per 90)</h4>
          <p className="text-xs text-slate-400">
            Comparado à média do setor ({player.sector}) no elenco 26/27
          </p>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chartData} outerRadius="70%">
            <PolarGrid stroke="rgba(255,255,255,0.12)" />
            <PolarAngleAxis dataKey="axis" stroke="#cbd5e1" fontSize={10.5} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name={player.shortName}
              dataKey="Jogador"
              stroke="#C8102E"
              fill="#C8102E"
              fillOpacity={0.44}
              strokeWidth={2}
            />
            <Radar
              name="Média Setor"
              dataKey="MediaSetor"
              stroke="#00B2A9"
              fill="#00B2A9"
              fillOpacity={0.16}
              strokeWidth={1.5}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0B0E11",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "10px",
                fontSize: "12px",
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
