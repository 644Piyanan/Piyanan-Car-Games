import { useEffect, useRef } from 'react';
import { RIVAL_TEMPLATES } from '../data/racingData';
import type {
  CarModel,
  ControlState,
  DriverCharacter,
  DriverSpecies,
  HudSnapshot,
  LeaderboardRow,
  RaceResult,
  TrackConfig,
} from '../types/game';
import {
  playBoostSound,
  playConeHit,
  playCountdownBeep,
  playFinishFanfare,
  playSplash,
  playTireCrash,
  stopEngineHum,
  updateEngineHum,
} from '../utils/sound';
import { recordRaceResult } from '../utils/storage';

interface RacingCanvasProps {
  car: CarModel;
  driver: DriverCharacter;
  track: TrackConfig;
  controlsRef: React.MutableRefObject<ControlState>;
  soundEnabled: boolean;
  raceKey: number;
  paused: boolean;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onFinish: (result: RaceResult) => void;
}

type ObstacleKind = 'cone' | 'tire' | 'puddle' | 'boost';

interface Obstacle {
  id: number;
  kind: ObstacleKind;
  lane: number; // 0..lanes-1
  xNorm: number; // 0..1 across road width
  distanceM: number; // meters from start
  radiusX: number; // normalized fraction of road width
  radiusM: number; // meters half-length
  hit: boolean;
  knockVx: number;
  knockRot: number;
}

interface RivalState {
  id: string;
  name: string;
  species: DriverSpecies;
  carColor: string;
  laneOffset: number; // 0..1 across road width
  distanceM: number;
  speedMs: number;
  finishTimeMs: number;
  wobblePhase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

const PIXELS_PER_METER = 10.5;
const KMH_TO_MS = 1000 / 3600;
const VISUAL_SPEED_SCALE = 1.0;

function generateObstacles(track: TrackConfig): Obstacle[] {
  const obstacles: Obstacle[] = [];
  let nextId = 1;
  const startSafeM = 120;
  const endSafeM = track.lengthMeters - 100;
  const rowStep = Math.round(96 - track.obstacleDensity * 38); // ~58m to ~76m

  for (let d = startSafeM; d < endSafeM; d += rowStep) {
    const jitter = (Math.random() - 0.5) * 14;
    const rowDist = d + jitter;
    const laneIndices = [0, 1, 2, 3];
    // Shuffle lanes so at least one lane is guaranteed clean
    for (let i = laneIndices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [laneIndices[i], laneIndices[j]] = [laneIndices[j], laneIndices[i]];
    }

    const hazardCount =
      Math.random() < track.obstacleDensity * 0.65 ? 2 : 1;

    for (let h = 0; h < hazardCount; h += 1) {
      const lane = laneIndices[h];
      const roll = Math.random();
      const totalHazardProb = track.puddleChance + track.coneChance + track.tireChance;
      const pNorm = track.puddleChance / totalHazardProb;
      const cNorm = track.coneChance / totalHazardProb;

      let kind: ObstacleKind = 'cone';
      if (roll < pNorm) {
        kind = 'puddle';
      } else if (roll < pNorm + cNorm) {
        kind = 'cone';
      } else {
        kind = 'tire';
      }

      const xNorm = (lane + 0.5 + (Math.random() - 0.5) * 0.25) / track.lanes;
      obstacles.push({
        id: nextId++,
        kind,
        lane,
        xNorm,
        distanceM: rowDist + (h === 1 ? (Math.random() - 0.5) * 10 : 0),
        radiusX: kind === 'puddle' ? 0.115 : kind === 'tire' ? 0.068 : 0.048,
        radiusM: kind === 'puddle' ? 3.8 : kind === 'tire' ? 2.1 : 1.7,
        hit: false,
        knockVx: 0,
        knockRot: 0,
      });
    }

    // Optional turbo boost strip on one of the safe lanes
    if (Math.random() < track.boostChance) {
      const safeLane = laneIndices[track.lanes - 1];
      obstacles.push({
        id: nextId++,
        kind: 'boost',
        lane: safeLane,
        xNorm: (safeLane + 0.5) / track.lanes,
        distanceM: rowDist + 6,
        radiusX: 0.075,
        radiusM: 4.5,
        hit: false,
        knockVx: 0,
        knockRot: 0,
      });
    }
  }

  return obstacles;
}

function generateRivals(track: TrackConfig): RivalState[] {
  return RIVAL_TEMPLATES.map((tpl, idx) => {
    const variance = (Math.random() - 0.5) * 10;
    const avgKmh = track.rivalBaseSpeedKmh + (tpl.skillFactor - 0.94) * track.rivalSpreadKmh * 2.1 + variance;
    const clampedKmh = Math.max(125, Math.min(248, avgKmh));
    const speedMs = clampedKmh * KMH_TO_MS;
    const lane = idx % track.lanes;
    return {
      id: tpl.id,
      name: tpl.name,
      species: tpl.species,
      carColor: tpl.carColor,
      laneOffset: (lane + 0.5) / track.lanes,
      distanceM: 12 + (idx % 4) * 16 + Math.floor(idx / 4) * 8,
      speedMs,
      finishTimeMs: (track.lengthMeters / speedMs) * 1000 + Math.random() * 1400,
      wobblePhase: Math.random() * Math.PI * 2,
    };
  });
}

function drawTopDownCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  primary: string,
  secondary: string,
  stripe: string,
  bodyStyle: CarModel['bodyStyle'],
  species: DriverSpecies,
  tiltRad: number,
  isPlayer: boolean,
  isNight: boolean,
  isBraking: boolean,
  isBoosting: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);

  // Night headlights cone
  if (isNight && isPlayer) {
    const grad = ctx.createLinearGradient(0, -h * 0.45, 0, -h * 4.4);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.34)');
    grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-w * 0.38, -h * 0.42);
    ctx.lineTo(-w * 1.45, -h * 4.4);
    ctx.lineTo(w * 1.45, -h * 4.4);
    ctx.lineTo(w * 0.38, -h * 0.42);
    ctx.closePath();
    ctx.fill();
  }

  // Boost exhaust flame
  if (isBoosting) {
    const flameH = 14 + Math.random() * 12;
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath();
    ctx.moveTo(-w * 0.24, h * 0.46);
    ctx.lineTo(0, h * 0.46 + flameH);
    ctx.lineTo(w * 0.24, h * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(-w * 0.12, h * 0.46);
    ctx.lineTo(0, h * 0.46 + flameH * 0.65);
    ctx.lineTo(w * 0.12, h * 0.46);
    ctx.closePath();
    ctx.fill();
  }

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 3, -h / 2 + 4, w, h, 8);
  ctx.fill();

  // Wheels
  const wheelW = Math.max(5, w * 0.17);
  const wheelH = Math.max(10, h * 0.21);
  ctx.fillStyle = '#090D16';
  ctx.fillRect(-w / 2 - 2.5, -h * 0.34, wheelW, wheelH);
  ctx.fillRect(w / 2 - wheelW + 2.5, -h * 0.34, wheelW, wheelH);
  ctx.fillRect(-w / 2 - 2.5, h * 0.16, wheelW, wheelH);
  ctx.fillRect(w / 2 - wheelW + 2.5, h * 0.16, wheelW, wheelH);

  // Chassis
  ctx.fillStyle = primary;
  if (bodyStyle === 'formula') {
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.52);
    ctx.lineTo(w * 0.26, -h * 0.16);
    ctx.lineTo(w * 0.4, h * 0.38);
    ctx.lineTo(-w * 0.4, h * 0.38);
    ctx.lineTo(-w * 0.26, -h * 0.16);
    ctx.closePath();
    ctx.fill();
    // Front & rear wings
    ctx.fillStyle = secondary;
    ctx.fillRect(-w * 0.5, -h * 0.48, w, 6);
    ctx.fillRect(-w * 0.48, h * 0.37, w * 0.96, 8);
  } else {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, bodyStyle === 'muscle' ? 6 : 10);
    ctx.fill();

    // Racing stripe
    ctx.fillStyle = stripe;
    ctx.fillRect(-w * 0.1, -h / 2 + 2, w * 0.2, h - 4);

    // Rear spoiler
    ctx.fillStyle = secondary;
    ctx.fillRect(-w * 0.48, h * 0.36, w * 0.96, 6);
  }

  // Windshield & cabin
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(-w * 0.33, -h * 0.2, w * 0.66, h * 0.42, 6);
  ctx.fill();

  // Cute tiny driver helmet visible inside cockpit!
  const headR = w * 0.2;
  ctx.fillStyle = isPlayer ? '#F8FAFC' : '#E2E8F0';
  ctx.beginPath();
  ctx.arc(0, h * 0.02, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species === 'cat' ? '#FDBA74' : species === 'shiba' ? '#F59E0B' : species === 'bear' ? '#D6B89C' : '#F8FAFC';
  if (species === 'bunny') {
    ctx.beginPath();
    ctx.ellipse(-headR * 0.45, -headR * 0.9, 2.6, 5.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(headR * 0.45, -headR * 0.9, 2.6, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'cat' || species === 'shiba') {
    ctx.beginPath();
    ctx.moveTo(-headR * 0.8, -headR * 0.2);
    ctx.lineTo(-headR * 0.4, -headR * 1.1);
    ctx.lineTo(0, -headR * 0.5);
    ctx.moveTo(headR * 0.8, -headR * 0.2);
    ctx.lineTo(headR * 0.4, -headR * 1.1);
    ctx.lineTo(0, -headR * 0.5);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(-headR * 0.65, -headR * 0.6, 3.2, 0, Math.PI * 2);
    ctx.arc(headR * 0.65, -headR * 0.6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-headR * 0.6, -headR * 0.25, headR * 1.2, headR * 0.42);

  // Headlights
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(-w * 0.36, -h / 2 + 1, 6, 3.5);
  ctx.fillRect(w * 0.36 - 6, -h / 2 + 1, 6, 3.5);

  // Taillights / Brake glow
  ctx.fillStyle = isBraking ? '#FF1F4B' : '#9F1239';
  ctx.fillRect(-w * 0.38, h / 2 - 4, 8, 3.5);
  ctx.fillRect(w * 0.38 - 8, h / 2 - 4, 8, 3.5);

  // Subtle player indicator arrow above nose
  if (isPlayer) {
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.72);
    ctx.lineTo(-5, -h * 0.86);
    ctx.lineTo(5, -h * 0.86);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function RacingCanvas({
  car,
  driver,
  track,
  controlsRef,
  soundEnabled,
  raceKey,
  paused,
  onHudUpdate,
  onFinish,
}: RacingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const pausedRef = useRef(paused);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;

    // Effective car + driver stats
    const effectiveMaxSpeedMs =
      car.maxSpeedKmh * (1 + driver.speedBonus) * KMH_TO_MS;
    const effectiveAccelMs2 =
      (car.accelRate * (1 + driver.accelBonus)) * 0.24;
    const effectiveGrip = Math.min(
      1,
      track.gripFactor + (1 - track.gripFactor) * Math.min(1, car.rainGrip * 0.72 + driver.gripBonus)
    );
    const effectiveHandlingNorm = (car.handling * (1 + driver.handlingBonus)) / 360;

    // Race simulation state
    let phase: 'countdown' | 'racing' | 'finished' = 'countdown';
    let countdownTimer = 3.0;
    let lastBeepInt = 4;
    let elapsedMs = 0;
    let penaltyMs = 0;
    let score = 0;
    let hits = 0;
    let distanceM = 0;
    let playerXNorm = 0.5;
    let playerVxNorm = 0;
    let speedMs = 0;
    let tiltRad = 0;
    let hydroplaneTimer = 0;
    let boostTimer = 0;
    let shakeTimer = 0;
    let flashTimer = 0;
    let lightningTimer = 3.2;
    let lastEventLabel: string | null = null;
    let lastEventType: 'hit' | 'puddle' | 'boost' | null = null;
    let lastEventTimer = 0;
    let finishedSent = false;

    const obstacles = generateObstacles(track);
    const rivals = generateRivals(track);
    const particles: Particle[] = [];
    const raindrops: RainDrop[] = Array.from({ length: Math.round(track.rainIntensity * 140) }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 14 + Math.random() * 14,
      speed: 1.5 + Math.random() * 1.1,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      speed: number
    ) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const mag = speed * (0.4 + Math.random() * 0.8);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          size: 2.5 + Math.random() * 3.5,
          color,
        });
      }
    };

    const getCurrentRank = () => {
      let ahead = 0;
      for (const r of rivals) {
        if (r.distanceM > distanceM) ahead += 1;
      }
      return ahead + 1;
    };

    const pushHud = (forceCountdown?: number) => {
      onHudUpdate({
        phase,
        countdownValue: forceCountdown ?? Math.ceil(countdownTimer),
        elapsedMs,
        penaltyMs,
        speedKmh: Math.round(speedMs / KMH_TO_MS),
        distanceMeters: Math.min(track.lengthMeters, Math.round(distanceM)),
        totalMeters: track.lengthMeters,
        score: Math.round(score),
        hits,
        rank: getCurrentRank(),
        totalRacers: rivals.length + 1,
        isHydroplaning: hydroplaneTimer > 0,
        isBoosting: boostTimer > 0,
        lastEventLabel: lastEventTimer > 0 ? lastEventLabel : null,
        lastEventType: lastEventTimer > 0 ? lastEventType : null,
      });
    };

    pushHud(3);

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const viewW = canvas.clientWidth || 800;
      const viewH = canvas.clientHeight || 520;
      const roadW = Math.min(Math.max(viewW * 0.72, 260), 540);
      const roadLeft = (viewW - roadW) / 2;
      const playerScreenY = viewH * 0.76;

      if (!pausedRef.current) {
        // Countdown phase
        if (phase === 'countdown') {
          countdownTimer -= dt;
          const beepInt = Math.ceil(countdownTimer);
          if (beepInt < lastBeepInt && beepInt >= 1) {
            lastBeepInt = beepInt;
            playCountdownBeep(soundEnabledRef.current, false);
          }
          if (countdownTimer <= 0) {
            phase = 'racing';
            countdownTimer = 0;
            playCountdownBeep(soundEnabledRef.current, true);
            lastEventLabel = 'GO!';
            lastEventType = 'boost';
            lastEventTimer = 0.85;
            pushHud(0);
          }
          updateEngineHum(soundEnabledRef.current, 0.08, true);
        }

        // Racing physics
        if (phase === 'racing') {
          elapsedMs += dt * 1000;
          const ctrl = controlsRef.current;

          if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
          if (hydroplaneTimer > 0) hydroplaneTimer = Math.max(0, hydroplaneTimer - dt);
          if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
          if (lastEventTimer > 0) lastEventTimer = Math.max(0, lastEventTimer - dt);

          const maxNowMs = effectiveMaxSpeedMs * (boostTimer > 0 ? 1.28 : 1.0);
          if (ctrl.gas) {
            speedMs += effectiveAccelMs2 * (boostTimer > 0 ? 1.7 : 1.0) * dt;
          } else if (ctrl.brake) {
            speedMs -= effectiveAccelMs2 * 2.1 * dt;
          } else {
            // gentle rolling coast
            speedMs -= effectiveAccelMs2 * 0.42 * dt;
          }
          speedMs = Math.max(0, Math.min(maxNowMs, speedMs));

          // Lateral steering with wet-track slippery inertia
          const steerInput = (ctrl.right ? 1 : 0) - (ctrl.left ? 1 : 0);
          const speedSteerFactor = 0.35 + Math.min(1, speedMs / (effectiveMaxSpeedMs * 0.55)) * 0.65;
          let targetVx = steerInput * effectiveHandlingNorm * 0.88 * speedSteerFactor;

          if (hydroplaneTimer > 0) {
            targetVx += Math.sin(now * 0.025) * 0.55;
          }

          // Slippery lerp: lower grip = slower damping & slight slide!
          const response = 4.2 + effectiveGrip * 9.5;
          playerVxNorm += (targetVx - playerVxNorm) * Math.min(1, response * dt);
          playerXNorm += playerVxNorm * dt;

          // Keep on track shoulders with slight curb drag
          if (playerXNorm < 0.06) {
            playerXNorm = 0.06;
            playerVxNorm = Math.max(0, playerVxNorm * -0.2);
            speedMs *= 1 - 0.55 * dt;
          } else if (playerXNorm > 0.94) {
            playerXNorm = 0.94;
            playerVxNorm = Math.min(0, playerVxNorm * -0.2);
            speedMs *= 1 - 0.55 * dt;
          }

          tiltRad = playerVxNorm * 0.22;
          distanceM += speedMs * VISUAL_SPEED_SCALE * dt;
          score += speedMs * dt * 2.6;

          // Update rain tire spray particles
          if (track.rainIntensity > 0 && speedMs > 18 && Math.random() < 0.65) {
            const px = roadLeft + playerXNorm * roadW;
            particles.push({
              x: px + (Math.random() - 0.5) * 26,
              y: playerScreenY + 26,
              vx: (Math.random() - 0.5) * 35,
              vy: 90 + Math.random() * 80,
              life: 0.25,
              maxLife: 0.25,
              size: 2.5 + Math.random() * 2,
              color: 'rgba(186, 230, 253, 0.55)',
            });
          }

          // Move AI rivals
          for (const r of rivals) {
            r.wobblePhase += dt * 1.8;
            r.distanceM += r.speedMs * dt;
          }

          // Check obstacle collisions
          const playerHalfW = 0.052;
          for (const obs of obstacles) {
            if (obs.hit) {
              obs.xNorm += obs.knockVx * dt;
              obs.knockRot += obs.knockVx * dt * 6;
              continue;
            }
            const distDiff = Math.abs(obs.distanceM - distanceM);
            const xDiff = Math.abs(obs.xNorm - playerXNorm);
            if (distDiff < obs.radiusM + 1.4 && xDiff < obs.radiusX + playerHalfW) {
              obs.hit = true;
              const obsScreenX = roadLeft + obs.xNorm * roadW;
              const obsScreenY = playerScreenY - (obs.distanceM - distanceM) * PIXELS_PER_METER;

              if (obs.kind === 'boost') {
                boostTimer = 1.35;
                score += 180;
                playBoostSound(soundEnabledRef.current);
                spawnParticles(obsScreenX, obsScreenY, 14, '#60A5FA', 180);
                lastEventLabel = 'TURBO BOOST +180';
                lastEventType = 'boost';
                lastEventTimer = 1.1;
              } else if (obs.kind === 'puddle') {
                hydroplaneTimer = 1.05 * (1.25 - car.rainGrip * 0.45);
                penaltyMs += 1000;
                hits += 1;
                speedMs *= 0.78 + car.rainGrip * 0.12;
                shakeTimer = 0.18;
                playSplash(soundEnabledRef.current);
                spawnParticles(obsScreenX, obsScreenY, 20, '#93C5FD', 190);
                lastEventLabel = 'แอ่งน้ำลื่น! +1.0s';
                lastEventType = 'puddle';
                lastEventTimer = 1.1;
              } else if (obs.kind === 'cone') {
                obs.knockVx = obs.xNorm >= playerXNorm ? 1.35 : -1.35;
                penaltyMs += 1500;
                hits += 1;
                speedMs *= 0.72 + car.armor * 0.18;
                shakeTimer = 0.22;
                playConeHit(soundEnabledRef.current);
                spawnParticles(obsScreenX, obsScreenY, 12, '#FB923C', 160);
                lastEventLabel = 'ชนกรวย! +1.5s';
                lastEventType = 'hit';
                lastEventTimer = 1.1;
              } else {
                // tire stack
                obs.knockVx = obs.xNorm >= playerXNorm ? 0.65 : -0.65;
                penaltyMs += 2500;
                hits += 1;
                speedMs *= 0.56 + car.armor * 0.22;
                shakeTimer = 0.34;
                playTireCrash(soundEnabledRef.current);
                spawnParticles(obsScreenX, obsScreenY, 16, '#F43F5E', 210);
                lastEventLabel = 'ชนยางรถยนต์! +2.5s';
                lastEventType = 'hit';
                lastEventTimer = 1.2;
              }
            }
          }

          updateEngineHum(
            soundEnabledRef.current,
            speedMs / Math.max(1, effectiveMaxSpeedMs),
            true
          );

          // Check Finish Line!
          if (distanceM >= track.lengthMeters && !finishedSent) {
            finishedSent = true;
            phase = 'finished';
            stopEngineHum();

            const totalTimeMs = elapsedMs + penaltyMs;
            const playerRow: LeaderboardRow = {
              id: 'player',
              name: `${driver.name} (คุณ)`,
              carColor: car.primaryColor,
              species: driver.species,
              timeMs: totalTimeMs,
              isPlayer: true,
              rank: 0,
            };

            const allRows: LeaderboardRow[] = [
              playerRow,
              ...rivals.map((r) => ({
                id: r.id,
                name: r.name,
                carColor: r.carColor,
                species: r.species,
                timeMs: r.finishTimeMs,
                isPlayer: false,
                rank: 0,
              })),
            ].sort((a, b) => a.timeMs - b.timeMs);

            allRows.forEach((row, i) => {
              row.rank = i + 1;
            });

            const finalRank = allRows.find((r) => r.isPlayer)?.rank ?? 16;
            const qualifiedNational = finalRank <= 10;
            const { previousBestMs, isNewBest } = recordRaceResult(
              track.id,
              totalTimeMs,
              finalRank
            );
            playFinishFanfare(soundEnabledRef.current, qualifiedNational);

            const bonusRankScore = Math.max(0, (17 - finalRank) * 200);
            const finalScore = Math.round(score + bonusRankScore);

            pushHud(0);
            onFinish({
              trackId: track.id,
              trackName: track.name,
              carName: car.name,
              driverName: driver.name,
              rawTimeMs: elapsedMs,
              penaltyMs,
              totalTimeMs,
              previousBestMs,
              isNewBest,
              score: finalScore,
              hits,
              rank: finalRank,
              qualifiedNational,
              leaderboard: allRows,
            });
          }
        }

        // Lightning ambience on Midnight Thunder GP
        if (track.hasLightning) {
          lightningTimer -= dt;
          if (lightningTimer <= 0) {
            flashTimer = 0.14;
            lightningTimer = 4.5 + Math.random() * 6;
          }
          if (flashTimer > 0) flashTimer = Math.max(0, flashTimer - dt);
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i -= 1) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) particles.splice(i, 1);
        }

        // Update rain streaks
        for (const drop of raindrops) {
          drop.y += drop.speed * dt;
          drop.x -= drop.speed * 0.18 * dt;
          if (drop.y > 1.05) {
            drop.y = -0.05;
            drop.x = Math.random() * 1.15;
          }
          if (drop.x < -0.1) drop.x = 1.05;
        }
      }

      // === RENDER ===
      ctx.save();
      if (shakeTimer > 0) {
        const mag = shakeTimer * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Background shoulder / surroundings
      ctx.fillStyle = track.shoulderColor;
      ctx.fillRect(0, 0, viewW, viewH);

      // Subtle grass/concrete stripe motion on shoulders
      const scrollPx = distanceM * PIXELS_PER_METER;
      const stripeH = 60;
      const offsetStripe = ((scrollPx % (stripeH * 2)) + stripeH * 2) % (stripeH * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.028)';
      for (let y = offsetStripe - stripeH * 2; y < viewH + stripeH; y += stripeH * 2) {
        ctx.fillRect(0, y, roadLeft, stripeH);
        ctx.fillRect(roadLeft + roadW, y, viewW - (roadLeft + roadW), stripeH);
      }

      // Asphalt surface
      ctx.fillStyle = track.roadColor;
      ctx.fillRect(roadLeft, 0, roadW, viewH);

      // Wet sheen reflections on rain/storm tracks
      if (track.rainIntensity > 0) {
        const sheenGrad = ctx.createLinearGradient(roadLeft, 0, roadLeft + roadW, 0);
        sheenGrad.addColorStop(0, 'rgba(59, 130, 246, 0.08)');
        sheenGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.05)');
        sheenGrad.addColorStop(1, 'rgba(225, 29, 72, 0.06)');
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(roadLeft, 0, roadW, viewH);
      }

      // FIA red/white (or blue/white) rumble curbs
      const curbW = 14;
      const curbSegH = 38;
      const curbOff = ((scrollPx % (curbSegH * 2)) + curbSegH * 2) % (curbSegH * 2);
      for (let y = curbOff - curbSegH * 2; y < viewH + curbSegH; y += curbSegH) {
        const isFirst = Math.floor((y - curbOff) / curbSegH) % 2 === 0;
        ctx.fillStyle = isFirst ? track.curbPrimary : track.curbSecondary;
        ctx.fillRect(roadLeft - curbW, y, curbW, curbSegH);
        ctx.fillRect(roadLeft + roadW, y, curbW, curbSegH);
      }

      // Passing trackside light poles
      const poleStep = 220;
      const poleOff = ((scrollPx % poleStep) + poleStep) % poleStep;
      for (let y = poleOff - poleStep; y < viewH + poleStep; y += poleStep) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(roadLeft - 38, y, 8, 8);
        ctx.fillRect(roadLeft + roadW + 30, y, 8, 8);
        if (track.isNight || track.rainIntensity > 0.5) {
          const glow = ctx.createRadialGradient(
            roadLeft - 34,
            y + 4,
            2,
            roadLeft - 34,
            y + 4,
            68
          );
          glow.addColorStop(0, 'rgba(59, 130, 246, 0.25)');
          glow.addColorStop(1, 'rgba(59, 130, 246, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(roadLeft - 34, y + 4, 68, 0, Math.PI * 2);
          ctx.fill();

          const glowR = ctx.createRadialGradient(
            roadLeft + roadW + 34,
            y + 4,
            2,
            roadLeft + roadW + 34,
            y + 4,
            68
          );
          glowR.addColorStop(0, 'rgba(225, 29, 72, 0.2)');
          glowR.addColorStop(1, 'rgba(225, 29, 72, 0)');
          ctx.fillStyle = glowR;
          ctx.beginPath();
          ctx.arc(roadLeft + roadW + 34, y + 4, 68, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Dashed lane dividers
      const dashLen = 36;
      const dashGap = 42;
      const dashCycle = dashLen + dashGap;
      const dashOff = ((scrollPx % dashCycle) + dashCycle) % dashCycle;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.34)';
      for (let lane = 1; lane < track.lanes; lane += 1) {
        const lx = roadLeft + (roadW * lane) / track.lanes - 2;
        for (let y = dashOff - dashCycle; y < viewH + dashCycle; y += dashCycle) {
          ctx.fillRect(lx, y, 4, dashLen);
        }
      }

      // Checkered Finish Line
      const finishScreenY = playerScreenY - (track.lengthMeters - distanceM) * PIXELS_PER_METER;
      if (finishScreenY > -100 && finishScreenY < viewH + 100) {
        const sqSize = roadW / 12;
        for (let r = 0; r < 2; r += 1) {
          for (let c = 0; c < 12; c += 1) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#F8FAFC' : '#0F172A';
            ctx.fillRect(roadLeft + c * sqSize, finishScreenY + r * 16 - 16, sqSize, 16);
          }
        }
        // Overhead FINISH gantry bar
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(roadLeft - 14, finishScreenY - 38, roadW + 28, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FINISH LINE · เส้นชัย', roadLeft + roadW / 2, finishScreenY - 24);
      }

      // Render Obstacles & Boost Pads
      for (const obs of obstacles) {
        const oy = playerScreenY - (obs.distanceM - distanceM) * PIXELS_PER_METER;
        if (oy < -80 || oy > viewH + 80) continue;
        const ox = roadLeft + obs.xNorm * roadW;

        ctx.save();
        ctx.translate(ox, oy);
        if (obs.knockRot) ctx.rotate(obs.knockRot);

        if (obs.kind === 'boost') {
          const bw = roadW * 0.14;
          ctx.fillStyle = 'rgba(37, 99, 235, 0.25)';
          ctx.fillRect(-bw / 2, -26, bw, 52);
          ctx.strokeStyle = '#60A5FA';
          ctx.lineWidth = 3.5;
          for (let k = -1; k <= 1; k += 1) {
            const cy = k * 14 + ((now * 0.08) % 14) - 7;
            ctx.beginPath();
            ctx.moveTo(-bw * 0.34, cy + 7);
            ctx.lineTo(0, cy - 5);
            ctx.lineTo(bw * 0.34, cy + 7);
            ctx.stroke();
          }
        } else if (obs.kind === 'puddle') {
          const rx = roadW * obs.radiusX;
          const ry = obs.radiusM * 6.5;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(-rx * 0.18, -ry * 0.14, rx * 0.6, ry * 0.5, 0.2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (obs.kind === 'cone') {
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath();
          ctx.arc(2, 4, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F97316';
          ctx.fillRect(-10, -10, 20, 20);
          ctx.fillStyle = '#FFF7ED';
          ctx.beginPath();
          ctx.arc(0, 0, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#EA580C';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // tire stack
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.arc(3, 5, 19, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#111827';
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#374151';
          ctx.beginPath();
          ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Render Rival Cartoon Cars
      for (const r of rivals) {
        const ry = playerScreenY - (r.distanceM - distanceM) * PIXELS_PER_METER;
        if (ry < -90 || ry > viewH + 90) continue;
        const rx =
          roadLeft +
          (r.laneOffset + Math.sin(r.wobblePhase) * 0.015) * roadW;
        drawTopDownCar(
          ctx,
          rx,
          ry,
          34,
          58,
          r.carColor,
          '#0F172A',
          '#FFFFFF',
          'gt',
          r.species,
          Math.cos(r.wobblePhase) * 0.03,
          false,
          track.isNight,
          false,
          false
        );
      }

      // Render Player Car
      const playerX = roadLeft + playerXNorm * roadW;
      drawTopDownCar(
        ctx,
        playerX,
        playerScreenY,
        38,
        66,
        car.primaryColor,
        car.secondaryColor,
        car.stripeColor,
        car.bodyStyle,
        driver.species,
        tiltRad,
        true,
        track.isNight,
        controlsRef.current.brake,
        boostTimer > 0
      );

      // Render Particles
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Render Rain Streaks
      if (track.rainIntensity > 0) {
        ctx.strokeStyle = track.isNight
          ? 'rgba(186, 230, 253, 0.38)'
          : 'rgba(219, 234, 254, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const drop of raindrops) {
          const dx = drop.x * viewW;
          const dy = drop.y * viewH;
          ctx.moveTo(dx, dy);
          ctx.lineTo(dx - drop.len * 0.25, dy + drop.len);
        }
        ctx.stroke();
      }

      // Night lightning flash
      if (flashTimer > 0) {
        ctx.fillStyle = `rgba(219, 234, 254, ${flashTimer * 2.1})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // Subtle night vignette around track edges
      if (track.isNight) {
        const vig = ctx.createRadialGradient(
          playerX,
          playerScreenY - 80,
          roadW * 0.32,
          viewW / 2,
          viewH / 2,
          Math.max(viewW, viewH) * 0.78
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(2, 6, 18, 0.62)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      ctx.restore();

      hudTimer += dt;
      if (hudTimer >= 0.065) {
        hudTimer = 0;
        pushHud();
      }

      if (phase !== 'finished') {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      stopEngineHum();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car.id, driver.id, track.id, raceKey]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full touch-none select-none"
      aria-label="สนามแข่งรถ Apex Sprint GP"
    />
  );
}
