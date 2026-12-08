import { describe, expect, it } from "vitest";
import { computeLiverpoolBaseline, predictNextMatch } from "./model";
import type { PredictionInputs, TeamMatchStats } from "@/types/football";

const sampleMatches: TeamMatchStats[] = [
  {
    matchId: "m1",
    date: "2026-11-01",
    competition: "PL",
    competitionName: "Premier League",
    round: "J10",
    venue: "HOME",
    opponent: "Arsenal",
    opponentShort: "ARS",
    goalsFor: 2,
    goalsAgainst: 1,
    result: "W",
    xgFor: 2.15,
    xgAgainst: 0.95,
    bigChancesCreated: 4,
    bigChancesConceded: 1,
    shots: 16,
    shotsOnTarget: 7,
    shotsConceded: 9,
    possessionPct: 57,
    ppda: 8.4,
    distanceCoveredKm: 114.2,
    distanceSource: "official_tracking",
    restDaysBeforeMatch: 4,
  },
  {
    matchId: "m2",
    date: "2026-11-22",
    competition: "PL",
    competitionName: "Premier League",
    round: "J12",
    venue: "HOME",
    opponent: "Manchester United",
    opponentShort: "MUN",
    goalsFor: 4,
    goalsAgainst: 0,
    result: "W",
    xgFor: 3.1,
    xgAgainst: 0.6,
    bigChancesCreated: 6,
    bigChancesConceded: 0,
    shots: 21,
    shotsOnTarget: 10,
    shotsConceded: 6,
    possessionPct: 62,
    ppda: 7.9,
    distanceCoveredKm: 115.8,
    distanceSource: "official_tracking",
    restDaysBeforeMatch: 7,
  },
  {
    matchId: "m3",
    date: "2026-12-05",
    competition: "PL",
    competitionName: "Premier League",
    round: "J14",
    venue: "AWAY",
    opponent: "Chelsea",
    opponentShort: "CHE",
    goalsFor: 0,
    goalsAgainst: 3,
    result: "L",
    xgFor: 1.05,
    xgAgainst: 1.9,
    bigChancesCreated: 1,
    bigChancesConceded: 3,
    shots: 11,
    shotsOnTarget: 3,
    shotsConceded: 14,
    possessionPct: 51,
    ppda: 10.2,
    distanceCoveredKm: 109.1,
    distanceSource: "official_tracking",
    restDaysBeforeMatch: 3,
  },
];

const baseInputs: PredictionInputs = {
  fixtureId: "fix-1",
  opponentName: "Leeds United",
  competition: "PL",
  venue: "HOME",
  liverpoolRestDays: 3,
  opponentRestDays: 6,
  matchesInLast14Days: 4,
  fatigueIntensity: 55,
  squadAvailabilityPct: 92,
  opponentAttackRating: 0.88,
  opponentDefenseRating: 1.22,
  opponentFormScore: -0.1,
};

describe("Liverpool Prediction Model (Dixon-Coles + Factors)", () => {
  it("normalizes win, draw, and loss probabilities to 100%", () => {
    const res = predictNextMatch(baseInputs, sampleMatches);
    const total = res.winProb + res.drawProb + res.lossProb;
    expect(total).toBeCloseTo(100, 1);
    expect(res.lambdaLiverpool).toBeGreaterThan(0.5);
    expect(res.topScores.length).toBe(5);
  });

  it("increases win probability at Anfield compared to away", () => {
    const home = predictNextMatch({ ...baseInputs, venue: "HOME" }, sampleMatches);
    const away = predictNextMatch({ ...baseInputs, venue: "AWAY" }, sampleMatches);
    expect(home.winProb).toBeGreaterThan(away.winProb);
  });

  it("reduces win probability when fatigue increases or squad availability drops", () => {
    const rested = predictNextMatch(
      { ...baseInputs, liverpoolRestDays: 7, matchesInLast14Days: 2, fatigueIntensity: 15 },
      sampleMatches
    );
    const fatigued = predictNextMatch(
      { ...baseInputs, liverpoolRestDays: 2, matchesInLast14Days: 5, fatigueIntensity: 90 },
      sampleMatches
    );
    const depleted = predictNextMatch(
      { ...restedInputs(baseInputs), squadAvailabilityPct: 70 },
      sampleMatches
    );

    expect(rested.winProb).toBeGreaterThan(fatigued.winProb);
    expect(rested.winProb).toBeGreaterThan(depleted.winProb);
  });

  it("computes positive baseline attack strength from sample matches", () => {
    const base = computeLiverpoolBaseline(sampleMatches);
    expect(base.attackStrength).toBeGreaterThan(1.0);
    expect(base.avgDistanceKm).toBeGreaterThan(105);
  });
});

function restedInputs(i: PredictionInputs): PredictionInputs {
  return { ...i, liverpoolRestDays: 7, matchesInLast14Days: 2, fatigueIntensity: 15 };
}
