export type CompetitionCode = "PL" | "UCL" | "EFL" | "FAC";

export type Venue = "HOME" | "AWAY";

export type DistanceSource =
  | "official_tracking"
  | "progressive_proxy"
  | "estimated_model";

export interface TeamMatchStats {
  matchId: string;
  date: string; // YYYY-MM-DD
  competition: CompetitionCode;
  competitionName: string;
  round: string;
  venue: Venue;
  opponent: string;
  opponentShort: string;
  goalsFor: number;
  goalsAgainst: number;
  result: "W" | "D" | "L";
  xgFor: number;
  xgAgainst: number;
  bigChancesCreated: number;
  bigChancesConceded: number;
  shots: number;
  shotsOnTarget: number;
  shotsConceded: number;
  possessionPct: number;
  ppda: number;
  distanceCoveredKm: number;
  distanceSource: DistanceSource;
  restDaysBeforeMatch: number;
}

export interface ShotEvent {
  id: string;
  matchDate: string;
  opponent: string;
  minute: number;
  x: number; // 0..100 (own goal -> opponent goal)
  y: number; // 0..100 (touchline -> touchline)
  xg: number;
  result: "Goal" | "Saved" | "Blocked" | "Missed";
  situation: string;
}

export interface HeatmapPoint {
  x: number; // 0..100
  y: number; // 0..100
  weight: number; // 0..1
}

export type PlayerSector = "GOL" | "DEF" | "MEI" | "ATA";

export interface PlayerSeasonStats {
  playerId: string;
  name: string;
  shortName: string;
  photoUrl?: string;
  shirtNumber: number;
  position: string;
  sector: PlayerSector;
  age: number;
  nationality: string;
  appearances: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  xg: number;
  xa: number;
  npxg: number;
  shots: number;
  shotsOnTarget: number;
  keyPasses: number;
  bigChancesCreated: number;
  progressivePasses: number;
  progressiveCarries: number;
  tacklesAndInterceptions: number;
  pressingIndex: number; // 0..100 índice de intensidade de pressão
  pressuresPer90: number; // pressões aplicadas por 90 min
  pressureSuccessPct: number; // % de recuperações após pressão
  shotCreatingActions: number; // SCA total (ações que geram chute)
  shotCreatingPasses: number; // passes que geram ação de chute
  scaPer90: number; // SCA por 90 min
  goalCreatingActions: number; // GCA (ações que geram gol)
  yellowCards: number;
  redCards: number;
  avgRating: number;
  distanceCoveredPer90Km: number;
  distanceSource: DistanceSource;
  heatmapPoints: HeatmapPoint[];
  shotsMap: ShotEvent[];
}

export interface OpponentProfile {
  name: string;
  shortName: string;
  leaguePosition: number;
  attackRating: number; // relative multiplier ~0.7..1.4
  defenseRating: number; // relative vulnerability ~0.7..1.4 (higher = concedes more)
  recentFormScore: number; // -1..+1
  xgPerGame: number;
  xgaPerGame: number;
  restDays: number;
}

export interface UpcomingFixture {
  fixtureId: string;
  date: string;
  kickoffUtc: string;
  competition: CompetitionCode;
  competitionName: string;
  round: string;
  venue: Venue;
  opponent: OpponentProfile;
  liverpoolRestDays: number;
  matchesInLast14Days: number;
  travelDistanceKm: number;
  keyAbsences: string[];
}

export interface DataProvenance {
  lastSyncedAt: string;
  season: string;
  sourcesUsed: {
    name: string;
    status: "live" | "cached" | "fallback";
    metrics: string[];
    note?: string;
  }[];
  notes: string[];
}

export interface LiverpoolDataset {
  team: {
    name: string;
    manager: string;
    season: string;
    leaguePosition: number;
    points: number;
  };
  matches: TeamMatchStats[];
  players: PlayerSeasonStats[];
  upcomingFixtures: UpcomingFixture[];
  provenance: DataProvenance;
}

export interface PredictionInputs {
  fixtureId: string;
  opponentName: string;
  competition: CompetitionCode;
  venue: Venue;
  liverpoolRestDays: number;
  opponentRestDays: number;
  matchesInLast14Days: number;
  fatigueIntensity: number; // 0 (descansado) a 100 (desgaste extremo)
  squadAvailabilityPct: number; // 50..100
  opponentAttackRating: number; // 0.6..1.5
  opponentDefenseRating: number; // 0.6..1.5
  opponentFormScore: number; // -1..1
  liverpoolFormOverride?: number; // -1..1 opcional para What-If
}

export interface FactorContribution {
  factor: string;
  impactPct: number; // deslocamento em pontos percentuais na P(Vitória)
  description: string;
  direction: "positive" | "negative" | "neutral";
}

export interface ScoreProbability {
  homeGoals: number;
  awayGoals: number;
  probability: number;
}

export interface PredictionResult {
  lambdaLiverpool: number;
  lambdaOpponent: number;
  winProb: number; // 0..100
  drawProb: number; // 0..100
  lossProb: number; // 0..100
  scoreMatrix: ScoreProbability[];
  topScores: ScoreProbability[];
  factors: FactorContribution[];
  expectedPoints: number;
  confidenceNote: string;
}
