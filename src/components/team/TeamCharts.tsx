"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TeamMatchStats } from "@/types/football";

interface TeamChartsProps {
  matches: TeamMatchStats[];
}

export function TeamCharts({ matches }: TeamChartsProps) {
  const ordered = [...matches].sort((a, b) => a.date.localeCompare(b.date));

  const trendData = ordered.map((m) => ({
    label: `${m.opponentShort} (${m.venue === "HOME" ? "C" : "F"})`,
    date: m.date,
    golsPro: m.goalsFor,
    xgPro: m.xgFor,
    golsContra: m.goalsAgainst,
    xgContra: m.xgAgainst,
    distancia: m.distanceCoveredKm,
    ppda: m.ppda,
  }));

  const homeMatches = ordered.filter((m) => m.venue === "HOME");
  const awayMatches = ordered.filter((m) => m.venue === "AWAY");

  const avg = (arr: TeamMatchStats[], fn: (m: TeamMatchStats) => number) =>
    arr.length ? Number((arr.reduce((s, m) => s + fn(m), 0) / arr.length).toFixed(2)) : 0;

  const venueComparison = [
    {
      metric: "Gols / jogo",
      Anfield: avg(homeMatches, (m) => m.goalsFor),
      Fora: avg(awayMatches, (m) => m.goalsFor),
    },
    {
      metric: "xG / jogo",
      Anfield: avg(homeMatches, (m) => m.xgFor),
      Fora: avg(awayMatches, (m) => m.xgFor),
    },
    {
      metric: "Gols Sofridos",
      Anfield: avg(homeMatches, (m) => m.goalsAgainst),
      Fora: avg(awayMatches, (m) => m.goalsAgainst),
    },
    {
      metric: "xG Sofrido",
      Anfield: avg(homeMatches, (m) => m.xgAgainst),
      Fora: avg(awayMatches, (m) => m.xgAgainst),
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Evolução Gols vs xG */}
      <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5 xl:col-span-2">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Evolução Ofensiva e Defensiva (xG vs xGA)
            </h3>
            <p className="text-xs text-slate-400">
              Comparação partida a partida de produção esperada a favor e cedida
            </p>
          </div>
          <span className="rounded-full bg-[#C8102E]/15 px-3 py-1 text-xs font-medium text-[#ff6b81]">
            Temporada 26/27
          </span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="xgForGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C8102E" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#C8102E" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="xgAgainstGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F6EB61" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#F6EB61" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B0E11",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="xgPro"
                name="xG a Favor"
                stroke="#C8102E"
                strokeWidth={2.5}
                fill="url(#xgForGrad)"
              />
              <Area
                type="monotone"
                dataKey="xgContra"
                name="xG Sofrido (xGA)"
                stroke="#F6EB61"
                strokeWidth={2}
                fill="url(#xgAgainstGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Anfield vs Fora */}
      <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-white">Anfield vs. Visitante</h3>
          <p className="text-xs text-slate-400">Médias por partida na temporada</p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={venueComparison} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B0E11",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Anfield" fill="#C8102E" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Fora" fill="#00B2A9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distância Percorrida & Intensidade */}
      <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5 xl:col-span-3">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Distância Percorrida por Jogo (km) & Intensidade de Pressão
            </h3>
            <p className="text-xs text-slate-400">
              Volume físico coletivo por partida (tracking oficial quando publicado ou estimativa calibrada por PPDA)
            </p>
          </div>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
              <YAxis domain={[95, 122]} stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0B0E11",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="distancia" name="Distância (km)" fill="#00B2A9" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
