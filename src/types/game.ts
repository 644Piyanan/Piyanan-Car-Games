export type CarBodyStyle = 'gt' | 'formula' | 'muscle' | 'rally';

export interface CarModel {
  id: string;
  name: string;
  subtitle: string;
  bodyStyle: CarBodyStyle;
  primaryColor: string;
  secondaryColor: string;
  stripeColor: string;
  maxSpeedKmh: number;
  accelRate: number;
  handling: number;
  rainGrip: number; // 0..1 resistance to wet sliding
  armor: number; // 0..1 reduces crash slowdown
  statSpeed: number; // 1..100 display bar
  statAccel: number; // 1..100 display bar
  statGrip: number; // 1..100 display bar
}

export type DriverSpecies = 'cat' | 'bear' | 'shiba' | 'bunny';

export interface DriverCharacter {
  id: string;
  name: string;
  nickname: string;
  species: DriverSpecies;
  helmetColor: string;
  visorColor: string;
  furColor: string;
  accentColor: string;
  perkLabel: string;
  accelBonus: number;
  speedBonus: number;
  gripBonus: number;
  handlingBonus: number;
}

export type WeatherType = 'clear' | 'rain' | 'storm';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface TrackConfig {
  id: string;
  name: string;
  subtitle: string;
  difficulty: DifficultyLevel;
  difficultyLabel: string;
  weather: WeatherType;
  weatherLabel: string;
  lengthMeters: number;
  lanes: number;
  roadColor: string;
  shoulderColor: string;
  curbPrimary: string;
  curbSecondary: string;
  gripFactor: number; // 1 = dry, <1 = slippery wet
  obstacleDensity: number;
  puddleChance: number;
  coneChance: number;
  tireChance: number;
  boostChance: number;
  rivalBaseSpeedKmh: number;
  rivalSpreadKmh: number;
  rainIntensity: number; // 0..1
  hasLightning: boolean;
  isNight: boolean;
}

export interface HudSnapshot {
  phase: 'countdown' | 'racing' | 'finished';
  countdownValue: number; // 3, 2, 1, 0 (GO)
  elapsedMs: number;
  penaltyMs: number;
  speedKmh: number;
  distanceMeters: number;
  totalMeters: number;
  score: number;
  hits: number;
  rank: number;
  totalRacers: number;
  isHydroplaning: boolean;
  isBoosting: boolean;
  lastEventLabel: string | null;
  lastEventType: 'hit' | 'puddle' | 'boost' | null;
}

export interface LeaderboardRow {
  id: string;
  name: string;
  carColor: string;
  species: DriverSpecies;
  timeMs: number;
  isPlayer: boolean;
  rank: number;
}

export interface RaceResult {
  trackId: string;
  trackName: string;
  carName: string;
  driverName: string;
  rawTimeMs: number;
  penaltyMs: number;
  totalTimeMs: number;
  previousBestMs: number | null;
  isNewBest: boolean;
  score: number;
  hits: number;
  rank: number;
  qualifiedNational: boolean; // rank 1..10 free national entry!
  leaderboard: LeaderboardRow[];
}

export interface TrackRecord {
  bestTimeMs: number;
  bestRank: number;
  plays: number;
}

export type GameScreen = 'garage' | 'racing' | 'finished';

export interface ControlState {
  left: boolean;
  right: boolean;
  gas: boolean;
  brake: boolean;
}
