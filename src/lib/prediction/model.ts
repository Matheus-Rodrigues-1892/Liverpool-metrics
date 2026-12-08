import type {
  FactorContribution,
  PredictionInputs,
  PredictionResult,
  ScoreProbability,
  TeamMatchStats,
} from "@/types/football";

const MAX_GOALS = 7;
const LEAGUE_AVG_GOALS = 1.42; // média Premier League/UCL por equipe
const DIXON_COLES_RHO = -0.075;

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function poissonPmf(k: number, lambda: number): number {
  const safeLambda = Math.max(0.05, lambda);
  return (Math.pow(safeLambda, k) * Math.exp(-safeLambda)) / factorial(k);
}

function dixonColesTau(
  x: number,
  y: number,
  lambdaX: number,
  lambdaY: number,
  rho: number
): number {
  if (x === 0 && y === 0) return 1 - lambdaX * lambdaY * rho;
  if (x === 0 && y === 1) return 1 + lambdaX * rho;
  if (x === 1 && y === 0) return 1 + lambdaY * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1;
}

export interface TeamBaseline {
  attackStrength: number; // razão vs média da liga (>1 melhor ataque)
  defenseVulnerability: number; // razão vs média da liga (<1 melhor defesa)
  formScore: number; // -1..+1 baseado nos últimos jogos
  avgDistanceKm: number;
}

/**
 * Calcula força base e forma recente do Liverpool a partir dos jogos da temporada 26/27,
 * combinando 65% xG/xGA e 35% gols reais com decaimento exponencial por recência.
 */
export function computeLiverpoolBaseline(matches: TeamMatchStats[]): TeamBaseline {
  if (matches.length === 0) {
    return {
      attackStrength: 1.25,
      defenseVulnerability: 0.78,
      formScore: 0.25,
      avgDistanceKm: 112.4,
    };
  }

  const sorted = [...matches].sort((a, b) => a.date.localeCompare(b.date));
  const n = sorted.length;
  const decay = 0.88;

  let weightedFor = 0;
  let weightedAgainst = 0;
  let totalWeight = 0;
  let weightedForm = 0;
  let formWeight = 0;
  let distanceSum = 0;

  sorted.forEach((m, idx) => {
    const age = n - 1 - idx;
    const w = Math.pow(decay, age);
    const blendedFor = 0.65 * m.xgFor + 0.35 * m.goalsFor;
    const blendedAgainst = 0.65 * m.xgAgainst + 0.35 * m.goalsAgainst;

    weightedFor += w * blendedFor;
    weightedAgainst += w * blendedAgainst;
    totalWeight += w;
    distanceSum += m.distanceCoveredKm;

    if (age < 6) {
      const fw = Math.pow(0.8, age);
      const ptsComponent = m.result === "W" ? 1 : m.result === "D" ? 0 : -1;
      const xgDiffComponent = Math.max(-1, Math.min(1, (m.xgFor - m.xgAgainst) / 1.8));
      weightedForm += fw * (0.45 * ptsComponent + 0.55 * xgDiffComponent);
      formWeight += fw;
    }
  });

  const avgFor = weightedFor / totalWeight;
  const avgAgainst = weightedAgainst / totalWeight;

  return {
    attackStrength: Math.max(0.7, Math.min(1.85, avgFor / LEAGUE_AVG_GOALS)),
    defenseVulnerability: Math.max(0.45, Math.min(1.6, avgAgainst / LEAGUE_AVG_GOALS)),
    formScore: formWeight > 0 ? weightedForm / formWeight : 0,
    avgDistanceKm: distanceSum / n,
  };
}

function computeFatigueLoad(
  restDays: number,
  matchesIn14Days: number,
  fatigueIntensity: number
): number {
  // Rest days penalty: <=2 days -> high, 3 -> moderate, 4-5 -> low, >=6 -> 0
  const restPenalty =
    restDays <= 2 ? 0.35 : restDays === 3 ? 0.2 : restDays === 4 ? 0.08 : restDays === 5 ? 0.03 : 0;
  const congestionPenalty = Math.max(0, (matchesIn14Days - 2) * 0.08);
  const intensityPenalty = (Math.max(0, Math.min(100, fatigueIntensity)) / 100) * 0.28;
  return Math.min(0.85, restPenalty + congestionPenalty + intensityPenalty);
}

function calculateProbabilities(lambdaLiv: number, lambdaOpp: number): {
  winProb: number;
  drawProb: number;
  lossProb: number;
  scoreMatrix: ScoreProbability[];
} {
  const rawMatrix: ScoreProbability[] = [];
  let sumProb = 0;

  for (let i = 0; i <= MAX_GOALS; i++) {
    for (let j = 0; j <= MAX_GOALS; j++) {
      const baseP = poissonPmf(i, lambdaLiv) * poissonPmf(j, lambdaOpp);
      const tau = dixonColesTau(i, j, lambdaLiv, lambdaOpp, DIXON_COLES_RHO);
      const p = Math.max(0, baseP * tau);
      rawMatrix.push({ homeGoals: i, awayGoals: j, probability: p });
      sumProb += p;
    }
  }

  let win = 0;
  let draw = 0;
  let loss = 0;

  const normalized = rawMatrix.map((cell) => {
    const prob = sumProb > 0 ? cell.probability / sumProb : 0;
    if (cell.homeGoals > cell.awayGoals) win += prob;
    else if (cell.homeGoals === cell.awayGoals) draw += prob;
    else loss += prob;
    return { ...cell, probability: prob * 100 };
  });

  return {
    winProb: win * 100,
    drawProb: draw * 100,
    lossProb: loss * 100,
    scoreMatrix: normalized,
  };
}

function computeLambdas(
  inputs: PredictionInputs,
  baseline: TeamBaseline
): {
  lambdaLiv: number;
  lambdaOpp: number;
  livFatigue: number;
  oppFatigue: number;
  livForm: number;
} {
  const livForm =
    inputs.liverpoolFormOverride !== undefined
      ? inputs.liverpoolFormOverride
      : baseline.formScore;

  const livFatigue = computeFatigueLoad(
    inputs.liverpoolRestDays,
    inputs.matchesInLast14Days,
    inputs.fatigueIntensity
  );

  const oppFatigue = computeFatigueLoad(
    inputs.opponentRestDays,
    Math.max(2, inputs.matchesInLast14Days - 1),
    Math.max(25, inputs.fatigueIntensity - 10)
  );

  // Vantagem de mando em Anfield vs Visitante
  const venueBoostLiv = inputs.venue === "HOME" ? 0.14 : -0.09;
  const venueBoostOpp = inputs.venue === "HOME" ? -0.11 : 0.11;

  // Ajuste de força por disponibilidade do elenco (100% = neutro)
  const availabilityDelta = (inputs.squadAvailabilityPct - 100) / 100; // <= 0
  const availabilityAttackAdj = availabilityDelta * 0.65;
  const availabilityDefenseAdj = -availabilityDelta * 0.45;

  // Ajuste de competição (mata-mata/UCL tende a ter ligeira cautela defensiva)
  const compScale = inputs.competition === "UCL" ? -0.03 : inputs.competition === "EFL" ? 0.04 : 0;

  const logBaseLiv = Math.log(
    LEAGUE_AVG_GOALS * baseline.attackStrength * inputs.opponentDefenseRating
  );
  const logBaseOpp = Math.log(
    LEAGUE_AVG_GOALS * inputs.opponentAttackRating * baseline.defenseVulnerability
  );

  const logLambdaLiv =
    logBaseLiv +
    venueBoostLiv +
    0.16 * livForm -
    0.26 * livFatigue +
    0.14 * oppFatigue +
    availabilityAttackAdj +
    compScale;

  const logLambdaOpp =
    logBaseOpp +
    venueBoostOpp +
    0.14 * inputs.opponentFormScore +
    0.2 * livFatigue -
    0.22 * oppFatigue +
    availabilityDefenseAdj +
    compScale;

  return {
    lambdaLiv: Math.max(0.25, Math.min(4.2, Math.exp(logLambdaLiv))),
    lambdaOpp: Math.max(0.2, Math.min(3.8, Math.exp(logLambdaOpp))),
    livFatigue,
    oppFatigue,
    livForm,
  };
}

/**
 * Executa a previsão completa do próximo jogo e calcula a contribuição explicável de cada fator.
 */
export function predictNextMatch(
  inputs: PredictionInputs,
  matches: TeamMatchStats[]
): PredictionResult {
  const baseline = computeLiverpoolBaseline(matches);
  const { lambdaLiv, lambdaOpp, livFatigue, livForm } = computeLambdas(inputs, baseline);
  const main = calculateProbabilities(lambdaLiv, lambdaOpp);

  // Análise de sensibilidade (contrafactual) para explicar cada fator
  const calcWinWith = (patch: Partial<PredictionInputs>, overrideBaseline?: Partial<TeamBaseline>) => {
    const mergedInputs = { ...inputs, ...patch };
    const mergedBase = { ...baseline, ...overrideBaseline };
    const { lambdaLiv: l1, lambdaOpp: l2 } = computeLambdas(mergedInputs, mergedBase);
    return calculateProbabilities(l1, l2).winProb;
  };

  // 1. Mando de campo (comparado a campo neutro)
  const neutralVenueLiv = computeLambdas(
    { ...inputs, venue: "HOME" },
    baseline
  );
  const neutralVenueAway = computeLambdas(
    { ...inputs, venue: "AWAY" },
    baseline
  );
  const neutralWin =
    (calculateProbabilities(neutralVenueLiv.lambdaLiv, neutralVenueLiv.lambdaOpp).winProb +
      calculateProbabilities(neutralVenueAway.lambdaLiv, neutralVenueAway.lambdaOpp).winProb) /
    2;
  const venueImpact = main.winProb - neutralWin;

  // 2. Força do adversário (comparado a adversário médio rating=1.0)
  const avgOppWin = calcWinWith({
    opponentAttackRating: 1.0,
    opponentDefenseRating: 1.0,
    opponentFormScore: 0,
  });
  const opponentImpact = main.winProb - avgOppWin;

  // 3. Forma recente do Liverpool (comparado a forma neutra = 0)
  const neutralFormWin = calcWinWith({ liverpoolFormOverride: 0 });
  const formImpact = main.winProb - neutralFormWin;

  // 4. Desgaste / Fadiga (comparado a descanso ideal: 6 dias, 2 jogos/14d, fadiga 15%)
  const restedWin = calcWinWith({
    liverpoolRestDays: 6,
    matchesInLast14Days: 2,
    fatigueIntensity: 15,
  });
  const fatigueImpact = main.winProb - restedWin;

  // 5. Desfalques / Disponibilidade do elenco (comparado a 100%)
  const fullSquadWin = calcWinWith({ squadAvailabilityPct: 100 });
  const squadImpact = main.winProb - fullSquadWin;

  const toFactor = (
    factor: string,
    impactPct: number,
    description: string
  ): FactorContribution => ({
    factor,
    impactPct: Number(impactPct.toFixed(1)),
    description,
    direction: impactPct > 0.4 ? "positive" : impactPct < -0.4 ? "negative" : "neutral",
  });

  const factors: FactorContribution[] = [
    toFactor(
      inputs.venue === "HOME" ? "Mando em Anfield" : "Jogo fora de casa",
      venueImpact,
      inputs.venue === "HOME"
        ? "Fator casa eleva produção ofensiva esperada e pressiona o adversário."
        : "Atuar fora reduz eficiência ofensiva e aumenta exposição defensiva."
    ),
    toFactor(
      `Força do Adversário (${inputs.opponentName})`,
      opponentImpact,
      `Ataque ${inputs.opponentAttackRating.toFixed(2)}x | Vulnerabilidade def. ${inputs.opponentDefenseRating.toFixed(2)}x vs média da liga.`
    ),
    toFactor(
      "Forma Recente (xG + Resultados)",
      formImpact,
      `Índice de forma recente do Liverpool: ${(livForm * 100).toFixed(0)} pts (ponderado por xG).`
    ),
    toFactor(
      "Desgaste & Calendário",
      fatigueImpact,
      `${inputs.liverpoolRestDays}d de descanso, ${inputs.matchesInLast14Days} jogos em 14d (carga ${(livFatigue * 100).toFixed(0)}%).`
    ),
    toFactor(
      "Disponibilidade do Elenco",
      squadImpact,
      `${inputs.squadAvailabilityPct}% da força titular disponível para a partida.`
    ),
  ].sort((a, b) => Math.abs(b.impactPct) - Math.abs(a.impactPct));

  const topScores = [...main.scoreMatrix]
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 5);

  const expectedPoints = (main.winProb / 100) * 3 + (main.drawProb / 100) * 1;

  return {
    lambdaLiverpool: Number(lambdaLiv.toFixed(2)),
    lambdaOpponent: Number(lambdaOpp.toFixed(2)),
    winProb: Number(main.winProb.toFixed(1)),
    drawProb: Number(main.drawProb.toFixed(1)),
    lossProb: Number((100 - Number(main.winProb.toFixed(1)) - Number(main.drawProb.toFixed(1))).toFixed(1)),
    scoreMatrix: main.scoreMatrix,
    topScores,
    factors,
    expectedPoints: Number(expectedPoints.toFixed(2)),
    confidenceNote:
      matches.length >= 10
        ? `Calibrado com ${matches.length} jogos reais da temporada 2026/27 (Dixon-Coles + Fatores).`
        : "Calibrado com amostra parcial da temporada 2026/27.",
  };
}
