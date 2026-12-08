"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Flame,
  Footprints,
  ShieldAlert,
  Target,
  TrendingUp,
} from "lucide-react";
import type { CompetitionCode, LiverpoolDataset } from "@/types/football";
import { TeamCharts } from "./TeamCharts";
import { MatchHistoryTable } from "./MatchHistoryTable";

interface TeamOverviewTabProps {
  dataset: LiverpoolDataset;
}

type FilterOption = "ALL" | CompetitionCode;

export function TeamOverviewTab({ dataset }: TeamOverviewTabProps) {
  const [compFilter, setCompFilter] = useState<FilterOption>("ALL");

  const filteredMatches = useMemo(() => {
    if (compFilter === "ALL") return dataset.matches;
    return dataset.matches.filter((m) => m.competition === compFilter);
  }, [dataset.matches, compFilter]);

  const summary = useMemo(() => {
    const n = filteredMatches.length || 1;
    const goalsFor = filteredMatches.reduce((s, m) => s + m.goalsFor, 0);
    const goalsAgainst = filteredMatches.reduce((s, m) => s + m.goalsAgainst, 0);
    const xgFor = filteredMatches.reduce((s, m) => s + m.xgFor, 0);
    const xgAgainst = filteredMatches.reduce((s, m) => s + m.xgAgainst, 0);
    const bigChances = filteredMatches.reduce((s, m) => s + m.bigChancesCreated, 0);
    const totalDist = filteredMatches.reduce((s, m) => s + m.distanceCoveredKm, 0);
    const avgPoss = filteredMatches.reduce((s, m) => s + m.possessionPct, 0) / n;
    const avgPpda = filteredMatches.reduce((s, m) => s + m.ppda, 0) / n;
    const wins = filteredMatches.filter((m) => m.result === "W").length;
    const draws = filteredMatches.filter((m) => m.result === "D").length;
    const losses = filteredMatches.filter((m) => m.result === "L").length;
    const cleanSheets = filteredMatches.filter((m) => m.goalsAgainst === 0).length;

    return {
      played: filteredMatches.length,
      goalsFor,
      goalsAgainst,
      xgFor,
      xgAgainst,
      bigChances,
      avgDist: totalDist / n,
      totalDist,
      avgPoss,
      avgPpda,
      wins,
      draws,
      losses,
      cleanSheets,
    };
  }, [filteredMatches]);

  const filterButtons: { id: FilterOption; label: string }[] = [
    { id: "ALL", label: "Todas Competições" },
    { id: "PL", label: "Premier League" },
    { id: "UCL", label: "Champions League" },
    { id: "EFL", label: "Carabao Cup" },
  ];

  const kpis = [
    {
      title: "Gols Feitos",
      value: `${summary.goalsFor}`,
      sub: `xG: ${summary.xgFor.toFixed(1)} (${summary.goalsFor - summary.xgFor >= 0 ? "+" : ""}${(
        summary.goalsFor - summary.xgFor
      ).toFixed(1)})`,
      icon: Target,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      title: "Gols Sofridos",
      value: `${summary.goalsAgainst}`,
      sub: `xGA: ${summary.xgAgainst.toFixed(1)} • ${summary.cleanSheets} Clean Sheets`,
      icon: ShieldAlert,
      accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
    {
      title: "Chances Criadas",
      value: `${summary.bigChances}`,
      sub: `${(summary.bigChances / Math.max(1, summary.played)).toFixed(1)} grandes chances / jogo`,
      icon: Flame,
      accent: "text-[#ff6b81] bg-[#C8102E]/15 border-[#C8102E]/30",
    },
    {
      title: "Distância Percorrida",
      value: `${summary.avgDist.toFixed(1)} km`,
      sub: `Total: ${summary.totalDist.toFixed(0)} km em ${summary.played} jogos`,
      icon: Footprints,
      accent: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    },
    {
      title: "xG Sofrido / Jogo",
      value: `${(summary.xgAgainst / Math.max(1, summary.played)).toFixed(2)}`,
      sub: `xG a favor/jogo: ${(summary.xgFor / Math.max(1, summary.played)).toFixed(2)}`,
      icon: Activity,
      accent: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    },
    {
      title: "Posse & Pressão",
      value: `${summary.avgPoss.toFixed(1)}%`,
      sub: `PPDA médio: ${summary.avgPpda.toFixed(1)} • ${summary.wins}V ${summary.draws}E ${summary.losses}D`,
      icon: TrendingUp,
      accent: "text-yellow-300 bg-yellow-500/10 border-yellow-500/20",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Filtros de competição */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Panorama Coletivo — Temporada 2026/27</h2>
          <p className="text-xs text-slate-400">
            Técnico: {dataset.team.manager} • {dataset.team.leaguePosition}º na Premier League ({dataset.team.points} pts)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {filterButtons.map((btn) => {
            const active = compFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setCompFilter(btn.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#C8102E] text-white shadow-lg shadow-[#C8102E]/25"
                    : "border border-white/10 bg-[#12171E] text-slate-300 hover:border-white/25 hover:text-white"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.title}
              className="rounded-2xl border border-white/10 bg-[#12171E] p-4 transition hover:border-white/20"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{kpi.title}</span>
                <span className={`rounded-lg border p-1.5 ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-white">{kpi.value}</div>
              <div className="mt-1 text-xs text-slate-400">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      <TeamCharts matches={filteredMatches} />
      <MatchHistoryTable matches={filteredMatches} />
    </div>
  );
}
