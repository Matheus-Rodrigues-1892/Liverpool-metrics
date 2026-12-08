"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  BatteryWarning,
  BrainCircuit,
  CalendarClock,
  MapPin,
  RotateCcw,
  Users,
} from "lucide-react";
import { predictNextMatch } from "@/lib/prediction/model";
import type {
  LiverpoolDataset,
  PredictionInputs,
  UpcomingFixture,
} from "@/types/football";
import { ScoreMatrix } from "./ScoreMatrix";

interface MatchPredictorTabProps {
  dataset: LiverpoolDataset;
}

function buildInitialInputs(fixture: UpcomingFixture): PredictionInputs {
  const baseFatigue = Math.min(
    85,
    Math.max(15, (6 - fixture.liverpoolRestDays) * 14 + fixture.matchesInLast14Days * 7)
  );
  return {
    fixtureId: fixture.fixtureId,
    opponentName: fixture.opponent.name,
    competition: fixture.competition,
    venue: fixture.venue,
    liverpoolRestDays: fixture.liverpoolRestDays,
    opponentRestDays: fixture.opponent.restDays,
    matchesInLast14Days: fixture.matchesInLast14Days,
    fatigueIntensity: baseFatigue,
    squadAvailabilityPct: fixture.keyAbsences.length > 0 ? 88 : 94,
    opponentAttackRating: fixture.opponent.attackRating,
    opponentDefenseRating: fixture.opponent.defenseRating,
    opponentFormScore: fixture.opponent.recentFormScore,
  };
}

export function MatchPredictorTab({ dataset }: MatchPredictorTabProps) {
  const fixtures = dataset.upcomingFixtures;
  const [selectedFixtureId, setSelectedFixtureId] = useState<string>(
    fixtures[0]?.fixtureId ?? ""
  );

  const selectedFixture = useMemo(
    () => fixtures.find((f) => f.fixtureId === selectedFixtureId) ?? fixtures[0],
    [fixtures, selectedFixtureId]
  );

  const [inputs, setInputs] = useState<PredictionInputs>(() =>
    selectedFixture
      ? buildInitialInputs(selectedFixture)
      : {
          fixtureId: "custom",
          opponentName: "Adversário",
          competition: "PL",
          venue: "HOME",
          liverpoolRestDays: 4,
          opponentRestDays: 5,
          matchesInLast14Days: 3,
          fatigueIntensity: 45,
          squadAvailabilityPct: 92,
          opponentAttackRating: 1.0,
          opponentDefenseRating: 1.0,
          opponentFormScore: 0,
        }
  );

  const handleSelectFixture = (fixture: UpcomingFixture) => {
    setSelectedFixtureId(fixture.fixtureId);
    setInputs(buildInitialInputs(fixture));
  };

  const prediction = useMemo(
    () => predictNextMatch(inputs, dataset.matches),
    [inputs, dataset.matches]
  );

  const opponentShort = selectedFixture?.opponent.shortName ?? inputs.opponentName.slice(0, 3).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Seletor de Próximo Jogo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Modelo Preditivo — Chance de Vitória no Próximo Jogo
          </h2>
          <p className="text-xs text-slate-400">
            Poisson Bivariado / Dixon-Coles ajustado por forma (xG), desgaste físico, força do adversário e mando
          </p>
        </div>

        {selectedFixture && (
          <button
            type="button"
            onClick={() => setInputs(buildInitialInputs(selectedFixture))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#12171E] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Cenário Real
          </button>
        )}
      </div>

      {/* Cards de próximos jogos */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {fixtures.map((fix) => {
          const active = fix.fixtureId === selectedFixture?.fixtureId;
          return (
            <button
              key={fix.fixtureId}
              type="button"
              onClick={() => handleSelectFixture(fix)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? "border-[#C8102E] bg-[#C8102E]/15 shadow-lg shadow-[#C8102E]/15"
                  : "border-white/10 bg-[#12171E] hover:border-white/25"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-semibold text-[#F6EB61]">{fix.competition}</span>
                <span>{fix.date}</span>
              </div>
              <div className="mt-1.5 font-semibold text-white">
                {fix.venue === "HOME" ? "vs " : "@ "}
                {fix.opponent.name}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>{fix.venue === "HOME" ? "Anfield" : "Fora"}</span>
                <span>Descanso: {fix.liverpoolRestDays}d</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Probabilidades Principais */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#161D26] to-[#11161C] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-[#C8102E]" />
                <h3 className="text-base font-bold text-white">
                  Liverpool {inputs.venue === "HOME" ? "vs" : "@"} {inputs.opponentName}
                </h3>
              </div>
              <span className="rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300">
                xG Projetado: <strong className="text-emerald-300">{prediction.lambdaLiverpool}</strong> —{" "}
                <strong className="text-amber-300">{prediction.lambdaOpponent}</strong>
              </span>
            </div>

            {/* 3 Cards Probabilidade */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <div className="text-xs font-medium text-emerald-300">Vitória Liverpool</div>
                <div className="mt-1 text-3xl font-extrabold text-white">
                  {prediction.winProb}%
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
                <div className="text-xs font-medium text-amber-300">Empate</div>
                <div className="mt-1 text-3xl font-extrabold text-white">
                  {prediction.drawProb}%
                </div>
              </div>
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-center">
                <div className="text-xs font-medium text-rose-300">Vitória {opponentShort}</div>
                <div className="mt-1 text-3xl font-extrabold text-white">
                  {prediction.lossProb}%
                </div>
              </div>
            </div>

            {/* Barra de distribuição */}
            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                style={{ width: `${prediction.winProb}%` }}
                className="bg-emerald-500 transition-all duration-300"
              />
              <div
                style={{ width: `${prediction.drawProb}%` }}
                className="bg-amber-400 transition-all duration-300"
              />
              <div
                style={{ width: `${prediction.lossProb}%` }}
                className="bg-rose-500 transition-all duration-300"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Pontos esperados: <strong className="text-white">{prediction.expectedPoints} pts</strong>
              </span>
              <span>
                Top placares:{" "}
                {prediction.topScores
                  .slice(0, 3)
                  .map((s) => `${s.homeGoals}–${s.awayGoals} (${s.probability.toFixed(1)}%)`)
                  .join(" • ")}
              </span>
            </div>
          </div>

          {/* Decomposição Explicável de Fatores */}
          <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-white">
                Explicabilidade: Impacto de Cada Fator na Chance de Vitória
              </h4>
              <p className="text-xs text-slate-400">{prediction.confidenceNote}</p>
            </div>
            <div className="space-y-3">
              {prediction.factors.map((f) => {
                const isPos = f.impactPct >= 0;
                const width = Math.min(100, Math.abs(f.impactPct) * 5);
                return (
                  <div
                    key={f.factor}
                    className="rounded-xl border border-white/5 bg-[#0B0E11]/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{f.factor}</span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          f.direction === "positive"
                            ? "text-emerald-400"
                            : f.direction === "negative"
                            ? "text-rose-400"
                            : "text-slate-400"
                        }`}
                      >
                        {isPos ? "+" : ""}
                        {f.impactPct.toFixed(1)} pp
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        style={{ width: `${Math.max(4, width)}%` }}
                        className={`h-full rounded-full ${
                          f.direction === "positive"
                            ? "bg-emerald-500"
                            : f.direction === "negative"
                            ? "bg-rose-500"
                            : "bg-slate-500"
                        }`}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">{f.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Simulador What-If + Matriz de Placares */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
            <h4 className="mb-1 text-sm font-semibold text-white">
              Simulador de Cenários (What-If)
            </h4>
            <p className="mb-4 text-xs text-slate-400">
              Ajuste desgaste, descanso, força do elenco ou mando e veja a probabilidade recalcular ao vivo
            </p>

            <div className="space-y-4 text-xs">
              {/* Mando */}
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-[#C8102E]" />
                  Local da Partida
                </span>
                <div className="flex rounded-lg border border-white/10 bg-[#0B0E11] p-0.5">
                  <button
                    type="button"
                    onClick={() => setInputs((p) => ({ ...p, venue: "HOME" }))}
                    className={`rounded-md px-2.5 py-1 font-medium ${
                      inputs.venue === "HOME" ? "bg-[#C8102E] text-white" : "text-slate-400"
                    }`}
                  >
                    Anfield (Casa)
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputs((p) => ({ ...p, venue: "AWAY" }))}
                    className={`rounded-md px-2.5 py-1 font-medium ${
                      inputs.venue === "AWAY" ? "bg-[#C8102E] text-white" : "text-slate-400"
                    }`}
                  >
                    Visitante
                  </button>
                </div>
              </div>

              {/* Dias de Descanso */}
              <div>
                <div className="mb-1 flex justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-cyan-400" />
                    Descanso do Liverpool
                  </span>
                  <span className="font-mono font-semibold text-white">
                    {inputs.liverpoolRestDays} dias
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  value={inputs.liverpoolRestDays}
                  onChange={(e) =>
                    setInputs((p) => ({ ...p, liverpoolRestDays: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8102E]"
                />
              </div>

              {/* Jogos em 14 dias */}
              <div>
                <div className="mb-1 flex justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 text-amber-400" />
                    Jogos nos últimos 14 dias
                  </span>
                  <span className="font-mono font-semibold text-white">
                    {inputs.matchesInLast14Days} jogos
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={inputs.matchesInLast14Days}
                  onChange={(e) =>
                    setInputs((p) => ({ ...p, matchesInLast14Days: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8102E]"
                />
              </div>

              {/* Desgaste Físico */}
              <div>
                <div className="mb-1 flex justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <BatteryWarning className="h-3.5 w-3.5 text-rose-400" />
                    Desgaste / Carga Física Acumulada
                  </span>
                  <span className="font-mono font-semibold text-white">
                    {inputs.fatigueIntensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={95}
                  value={inputs.fatigueIntensity}
                  onChange={(e) =>
                    setInputs((p) => ({ ...p, fatigueIntensity: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8102E]"
                />
              </div>

              {/* Disponibilidade do Elenco */}
              <div>
                <div className="mb-1 flex justify-between text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-emerald-400" />
                    Disponibilidade dos Titulares
                  </span>
                  <span className="font-mono font-semibold text-white">
                    {inputs.squadAvailabilityPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={65}
                  max={100}
                  value={inputs.squadAvailabilityPct}
                  onChange={(e) =>
                    setInputs((p) => ({ ...p, squadAvailabilityPct: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8102E]"
                />
              </div>
            </div>
          </div>

          <ScoreMatrix matrix={prediction.scoreMatrix} opponentShort={opponentShort} />
        </div>
      </div>
    </div>
  );
}
