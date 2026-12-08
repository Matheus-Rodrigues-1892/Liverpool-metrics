"use client";

import { useState } from "react";
import {
  BarChart3,
  BrainCircuit,
  CheckCircle2,
  Database,
  RefreshCw,
  Users,
} from "lucide-react";
import type { LiverpoolDataset } from "@/types/football";
import { TeamOverviewTab } from "./team/TeamOverviewTab";
import { PlayersTab } from "./players/PlayersTab";
import { MatchPredictorTab } from "./predictor/MatchPredictorTab";

interface LiverpoolDashboardProps {
  initialDataset: LiverpoolDataset;
}

type TabId = "team" | "players" | "predictor";

export function LiverpoolDashboard({ initialDataset }: LiverpoolDashboardProps) {
  const [dataset, setDataset] = useState<LiverpoolDataset>(initialDataset);
  const [activeTab, setActiveTab] = useState<TabId>("team");
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSyncMessage(data.error || "Falha ao sincronizar");
      } else if (data.dataset) {
        setDataset(data.dataset);
        setSyncMessage("Dados atualizados com sucesso!");
      }
    } catch {
      setSyncMessage("Erro de rede ao sincronizar.");
    } finally {
      setSyncing(false);
    }
  };

  const tabs: { id: TabId; label: string; icon: typeof BarChart3 }[] = [
    { id: "team", label: "Time (Temporada 26/27)", icon: BarChart3 },
    { id: "players", label: "Jogadores & Mapas de Calor", icon: Users },
    { id: "predictor", label: "Previsão do Próximo Jogo", icon: BrainCircuit },
  ];

  const syncedDate = new Date(dataset.provenance.lastSyncedAt).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });

  return (
    <div className="min-h-screen bg-[#0B0E11] text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B0E11]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C8102E] to-[#8a081d] font-black tracking-tight text-white shadow-lg shadow-[#C8102E]/30">
              LFC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  Anfield Analytics
                </h1>
                <span className="rounded-full border border-[#F6EB61]/30 bg-[#F6EB61]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F6EB61]">
                  2026/27
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Liverpool FC • Desempenho Coletivo, Mapas de Calor & Modelo Preditivo
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#12171E] px-3 py-1.5 text-xs text-slate-400 md:flex">
              <Database className="h-3.5 w-3.5 text-emerald-400" />
              <span>Última coleta: {syncedDate}</span>
            </div>

            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-2 rounded-xl border border-[#C8102E]/40 bg-[#C8102E]/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#C8102E] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Buscando na internet..." : "Atualizar Dados"}
            </button>
          </div>
        </div>

        {/* Navegação de Abas */}
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-3 sm:px-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-[#C8102E] text-white shadow-lg shadow-[#C8102E]/25"
                    : "bg-[#12171E] text-slate-400 hover:bg-[#19202A] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {syncMessage && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{syncMessage}</span>
          </div>
        )}

        {activeTab === "team" && <TeamOverviewTab dataset={dataset} />}
        {activeTab === "players" && <PlayersTab players={dataset.players} />}
        {activeTab === "predictor" && <MatchPredictorTab dataset={dataset} />}

        {/* Rodapé de Proveniência das Fontes */}
        <footer className="mt-10 rounded-2xl border border-white/10 bg-[#12171E] p-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-200">Fontes de Dados & Proveniência</span>
            <div className="flex flex-wrap gap-2">
              {dataset.provenance.sourcesUsed.map((src) => (
                <span
                  key={src.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0E11] px-2.5 py-1 text-[11px]"
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      src.status === "live"
                        ? "bg-emerald-400"
                        : src.status === "cached"
                        ? "bg-amber-400"
                        : "bg-slate-400"
                    }`}
                  />
                  {src.name} ({src.status})
                </span>
              ))}
            </div>
          </div>
          {dataset.provenance.notes.map((n, i) => (
            <p key={i} className="mt-2 text-[11px] text-slate-500">
              • {n}
            </p>
          ))}
        </footer>
      </main>
    </div>
  );
}
