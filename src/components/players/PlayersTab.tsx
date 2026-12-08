"use client";

import { useMemo, useState } from "react";
import { Flame, Search, Sparkles, Timer, Zap } from "lucide-react";
import type { PlayerSeasonStats, PlayerSector } from "@/types/football";
import { PitchHeatmap } from "./PitchHeatmap";
import { PlayerRadarChart } from "./PlayerRadarChart";

interface PlayersTabProps {
  players: PlayerSeasonStats[];
}

type SectorFilter = "ALL" | PlayerSector;
type SortKey =
  | "minutes"
  | "goals"
  | "shotCreatingActions"
  | "pressingIndex"
  | "avgRating"
  | "xg";

const SECTOR_BADGE: Record<PlayerSector, string> = {
  GOL: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  DEF: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  MEI: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  ATA: "bg-[#C8102E]/20 text-[#ff7b90] border-[#C8102E]/35",
};

export function PlayersTab({ players }: PlayersTabProps) {
  const [search, setSearch] = useState("");
  const [sector, setSector] = useState<SectorFilter>("ALL");
  const [per90Mode, setPer90Mode] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("minutes");
  const [selectedId, setSelectedId] = useState<string>(players[0]?.playerId ?? "");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players
      .filter((p) => (sector === "ALL" ? true : p.sector === sector))
      .filter((p) =>
        q ? p.name.toLowerCase().includes(q) || p.position.toLowerCase().includes(q) : true
      )
      .sort((a, b) => b[sortBy] - a[sortBy]);
  }, [players, search, sector, sortBy]);

  const activePlayer = useMemo(() => {
    return (
      players.find((p) => p.playerId === selectedId) ??
      filtered[0] ??
      players[0]
    );
  }, [players, filtered, selectedId]);

  const fmtVal = (val: number, mins: number, decimals = 0) => {
    if (!per90Mode) {
      return decimals === 0 ? `${Math.round(val)}` : val.toFixed(decimals);
    }
    const p90 = mins > 0 ? (val / mins) * 90 : 0;
    return p90.toFixed(2);
  };

  return (
    <div className="space-y-5">
      {/* Título e Toggle Global de Modo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Elenco Utilizado & Painel Individual (2026/27)
          </h2>
          <p className="text-xs text-slate-400">
            Selecione um jogador na lista lateral para abrir métricas completas, Índice de Pressão, Ações que Geram Chute (SCA) e Mapa de Calor
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPer90Mode((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            per90Mode
              ? "border-[#00B2A9]/45 bg-[#00B2A9]/15 text-[#4fd1c5]"
              : "border-white/10 bg-[#12171E] text-slate-300 hover:border-white/25"
          }`}
        >
          <Timer className="h-3.5 w-3.5" />
          {per90Mode ? "Exibição: Por 90 Minutos" : "Exibição: Totais da Temporada"}
        </button>
      </div>

      {/* Layout Master-Detail: Barra Lateral de Jogadores + Dossiê ao Lado */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* ABA LATERAL DE JOGADORES */}
        <aside className="flex flex-col rounded-2xl border border-white/10 bg-[#12171E] lg:col-span-4 lg:sticky lg:top-32 lg:max-h-[calc(100vh-150px)]">
          <div className="space-y-3 border-b border-white/10 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar jogador ou posição..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0E11] py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-[#C8102E] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {(["ALL", "GOL", "DEF", "MEI", "ATA"] as SectorFilter[]).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSector(sec)}
                  className={`flex-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    sector === sec
                      ? "bg-[#C8102E] text-white"
                      : "bg-[#0B0E11] text-slate-400 hover:text-white"
                  }`}
                >
                  {sec === "ALL" ? "Todos" : sec}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>{filtered.length} atletas</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="rounded-lg border border-white/10 bg-[#0B0E11] px-2 py-1 text-xs text-white focus:outline-none"
              >
                <option value="minutes">Ordenar: Minutos</option>
                <option value="goals">Ordenar: Gols</option>
                <option value="shotCreatingActions">Ordenar: Ações p/ Chute (SCA)</option>
                <option value="pressingIndex">Ordenar: Índice de Pressão</option>
                <option value="xg">Ordenar: xG</option>
                <option value="avgRating">Ordenar: Rating</option>
              </select>
            </div>
          </div>

          {/* Lista rolável de jogadores com resumo rápido */}
          <div className="flex-1 divide-y divide-white/5 overflow-y-auto p-2">
            {filtered.map((p) => {
              const isSelected = activePlayer?.playerId === p.playerId;
              return (
                <button
                  key={p.playerId}
                  type="button"
                  onClick={() => setSelectedId(p.playerId)}
                  className={`w-full rounded-xl p-3 text-left transition ${
                    isSelected
                      ? "border border-[#C8102E]/60 bg-[#C8102E]/15 shadow-inner"
                      : "border border-transparent hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B0E11] font-mono text-xs font-bold text-slate-200">
                        {p.shirtNumber}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">
                          {p.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span
                            className={`rounded border px-1.5 py-0 text-[10px] font-semibold ${
                              SECTOR_BADGE[p.sector]
                            }`}
                          >
                            {p.sector} • {p.position}
                          </span>
                          <span>{p.minutes}&apos;</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-mono text-xs font-bold text-emerald-300">
                        {p.avgRating.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Mini métricas na barra lateral */}
                  <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-lg bg-[#0B0E11]/70 px-2 py-1.5 text-center text-[10px]">
                    <div>
                      <div className="text-slate-500">G / A</div>
                      <div className="font-semibold text-slate-200">
                        {p.goals}/{p.assists}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">SCA</div>
                      <div className="font-semibold text-cyan-300">
                        {p.shotCreatingActions}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Pressão</div>
                      <div className="font-semibold text-amber-300">
                        {p.pressingIndex.toFixed(0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">xG</div>
                      <div className="font-semibold text-emerald-300">
                        {p.xg.toFixed(1)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* PAINEL DE DETALHES DO JOGADOR SELECIONADO */}
        <section className="space-y-5 lg:col-span-8">
          {activePlayer ? (
            <>
              {/* Cabeçalho + Cards de Métricas */}
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#161D26] to-[#11161C] p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#C8102E]/50 bg-[#C8102E]/20 text-2xl font-black text-white shadow-lg shadow-[#C8102E]/20">
                      #{activePlayer.shirtNumber}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-extrabold text-white">
                          {activePlayer.name}
                        </h3>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                            SECTOR_BADGE[activePlayer.sector]
                          }`}
                        >
                          {activePlayer.sector} ({activePlayer.position})
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {activePlayer.age} anos • {activePlayer.nationality} •{" "}
                        {activePlayer.appearances} jogos ({activePlayer.starts} titular) •{" "}
                        {activePlayer.minutes} minutos em campo
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-center">
                      <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                        <Flame className="h-3 w-3" />
                        Pressão
                      </div>
                      <div className="text-lg font-extrabold text-white">
                        {activePlayer.pressingIndex.toFixed(0)}
                        <span className="text-xs font-normal text-slate-400">/100</span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2 text-center">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                        Rating
                      </div>
                      <div className="text-lg font-extrabold text-white">
                        {activePlayer.avgRating.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Destaque para as novas métricas pedidas */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-amber-500/20 bg-[#0B0E11]/80 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                        <Zap className="h-3.5 w-3.5" />
                        Índice de Pressão & Intensidade
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        {activePlayer.pressureSuccessPct.toFixed(1)}% recuperação
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-3">
                      <span className="text-2xl font-extrabold text-white">
                        {activePlayer.pressingIndex.toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400">
                        {activePlayer.pressuresPer90.toFixed(1)} pressões/90 •{" "}
                        {activePlayer.distanceCoveredPer90Km.toFixed(1)} km/90
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: `${activePlayer.pressingIndex}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-[#C8102E]"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-cyan-500/20 bg-[#0B0E11]/80 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        Passes & Ações que Geram Chute (SCA)
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        {activePlayer.scaPer90.toFixed(2)} SCA/90
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline gap-3">
                      <span className="text-2xl font-extrabold text-white">
                        {fmtVal(activePlayer.shotCreatingPasses, activePlayer.minutes, 0)}
                      </span>
                      <span className="text-xs text-slate-400">
                        passes p/ chute • {fmtVal(activePlayer.shotCreatingActions, activePlayer.minutes, 0)} ações totais •{" "}
                        {activePlayer.goalCreatingActions} GCA
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: `${Math.min(100, activePlayer.scaPer90 * 18)}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Grid completo de métricas */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    {
                      label: per90Mode ? "Gols / 90" : "Gols",
                      val: fmtVal(activePlayer.goals, activePlayer.minutes, 0),
                      sub: `xG ${fmtVal(activePlayer.xg, activePlayer.minutes, 2)}`,
                    },
                    {
                      label: per90Mode ? "Assist. / 90" : "Assistências",
                      val: fmtVal(activePlayer.assists, activePlayer.minutes, 0),
                      sub: `xA ${fmtVal(activePlayer.xa, activePlayer.minutes, 2)}`,
                    },
                    {
                      label: per90Mode ? "Passes Chave / 90" : "Passes Chave",
                      val: fmtVal(activePlayer.keyPasses, activePlayer.minutes, 0),
                      sub: `${activePlayer.bigChancesCreated} grandes chances`,
                    },
                    {
                      label: per90Mode ? "Chutes / 90" : "Finalizações",
                      val: fmtVal(activePlayer.shots, activePlayer.minutes, 0),
                      sub: `${activePlayer.shotsOnTarget} no alvo`,
                    },
                    {
                      label: per90Mode ? "Passes Prog. / 90" : "Passes Progressivos",
                      val: fmtVal(activePlayer.progressivePasses, activePlayer.minutes, 0),
                      sub: `${fmtVal(activePlayer.progressiveCarries, activePlayer.minutes, 0)} conduções`,
                    },
                    {
                      label: per90Mode ? "Ações Def. / 90" : "Desarmes + Intercep.",
                      val: fmtVal(activePlayer.tacklesAndInterceptions, activePlayer.minutes, 0),
                      sub: `${activePlayer.yellowCards} CA • ${activePlayer.redCards} CV`,
                    },
                    {
                      label: "Distância / 90",
                      val: `${activePlayer.distanceCoveredPer90Km.toFixed(1)} km`,
                      sub: "Carga aeróbica média",
                    },
                    {
                      label: "npxG (sem pênalti)",
                      val: fmtVal(activePlayer.npxg, activePlayer.minutes, 2),
                      sub: `${activePlayer.minutes} min jogados`,
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-white/5 bg-[#0B0E11]/65 p-3"
                    >
                      <div className="text-[11px] text-slate-400">{stat.label}</div>
                      <div className="mt-0.5 text-lg font-bold text-white">{stat.val}</div>
                      <div className="text-[10px] text-slate-500">{stat.sub}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mapa de Calor melhorado + Radar */}
              <PitchHeatmap
                playerName={activePlayer.name}
                position={activePlayer.position}
                heatmapPoints={activePlayer.heatmapPoints}
                shotsMap={activePlayer.shotsMap}
              />

              <PlayerRadarChart player={activePlayer} squad={players} />
            </>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[#12171E] p-10 text-center text-sm text-slate-400">
              Nenhum jogador encontrado para o filtro selecionado.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
