/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowLeft,
} from 'lucide-react';
import { CARS, DRIVERS, TRACKS } from './data/racingData';
import type {
  CarModel,
  ControlState,
  DriverCharacter,
  GameScreen,
  HudSnapshot,
  RaceResult,
  TrackConfig,
} from './types/game';
import {
  formatRaceTime,
  loadQualifiedCount,
  loadSoundEnabled,
  loadTrackRecords,
  saveSoundEnabled,
  type TrackRecordsMap,
} from './utils/storage';
import { stopEngineHum } from './utils/sound';
import { GarageScreen } from './components/GarageScreen';
import { RacingCanvas } from './components/RacingCanvas';
import { FinishModal } from './components/FinishModal';

const INITIAL_HUD: HudSnapshot = {
  phase: 'countdown',
  countdownValue: 3,
  elapsedMs: 0,
  penaltyMs: 0,
  speedKmh: 0,
  distanceMeters: 0,
  totalMeters: TRACKS[0].lengthMeters,
  score: 0,
  hits: 0,
  rank: 16,
  totalRacers: 16,
  isHydroplaning: false,
  isBoosting: false,
  lastEventLabel: null,
  lastEventType: null,
};

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('garage');
  const [selectedCar, setSelectedCar] = useState<CarModel>(CARS[0]);
  const [selectedDriver, setSelectedDriver] = useState<DriverCharacter>(DRIVERS[0]);
  const [selectedTrack, setSelectedTrack] = useState<TrackConfig>(TRACKS[1]); // default Monsoon Bay rain showcase!
  const [raceKey, setRaceKey] = useState<number>(1);
  const [paused, setPaused] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [records, setRecords] = useState<TrackRecordsMap>(() => loadTrackRecords());
  const [qualifiedCount, setQualifiedCount] = useState<number>(() => loadQualifiedCount());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastResult, setLastResult] = useState<RaceResult | null>(null);

  const controlsRef = useRef<ControlState>({
    left: false,
    right: false,
    gas: false,
    brake: false,
  });

  const [pressedUi, setPressedUi] = useState<ControlState>({
    left: false,
    right: false,
    gas: false,
    brake: false,
  });

  const setControl = useCallback((key: keyof ControlState, value: boolean) => {
    controlsRef.current[key] = value;
    setPressedUi((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }));
  }, []);

  const resetControls = useCallback(() => {
    controlsRef.current = { left: false, right: false, gas: false, brake: false };
    setPressedUi({ left: false, right: false, gas: false, brake: false });
  }, []);

  const handleStartRace = useCallback(() => {
    resetControls();
    setPaused(false);
    setHud({ ...INITIAL_HUD, totalMeters: selectedTrack.lengthMeters });
    setLastResult(null);
    setRaceKey((k) => k + 1);
    setScreen('racing');
  }, [resetControls, selectedTrack.lengthMeters]);

  const handleBackToGarage = useCallback(() => {
    stopEngineHum();
    resetControls();
    setPaused(false);
    setScreen('garage');
  }, [resetControls]);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    saveSoundEnabled(next);
    if (!next) stopEngineHum();
  };

  const handleFinish = useCallback((result: RaceResult) => {
    resetControls();
    setLastResult(result);
    setRecords(loadTrackRecords());
    setQualifiedCount(loadQualifiedCount());
    setScreen('finished');
  }, [resetControls]);

  // Keyboard controls
  useEffect(() => {
    if (screen !== 'racing' && screen !== 'finished') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'finished' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        handleStartRace();
        return;
      }

      if (screen !== 'racing') return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        setControl('left', true);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        setControl('right', true);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setControl('gas', true);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setControl('brake', true);
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        setControl('left', false);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        setControl('right', false);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        setControl('gas', false);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        setControl('brake', false);
      }
    };

    const onBlur = () => resetControls();

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen, setControl, resetControls, handleStartRace]);

  const progressPct =
    hud.totalMeters > 0 ? Math.min(100, (hud.distanceMeters / hud.totalMeters) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] flex flex-col">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1E2638] bg-[#0B0E14]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={handleBackToGarage}
            className="font-display text-xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Apex <span className="text-[#E11D48]">Sprint</span>
          </button>

          <div className="hidden sm:flex items-center gap-4 text-xs text-[#94A3B8]">
            <span>Top 1–10 แข่งระดับประเทศฟรี</span>
            <span aria-hidden="true">·</span>
            <span>เล่นได้ทันทีในเบราว์เซอร์</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
              className="rounded-md border border-[#263147] bg-[#131926] p-2 text-[#CBD5E1] hover:text-white hover:border-[#3A4969] transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {screen === 'racing' && (
              <>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? 'เล่นต่อ' : 'หยุดชั่วคราว'}
                  className="rounded-md border border-[#263147] bg-[#131926] p-2 text-[#CBD5E1] hover:text-white hover:border-[#3A4969] transition-colors cursor-pointer"
                >
                  {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleStartRace}
                  aria-label="เริ่มแข่งใหม่"
                  className="rounded-md border border-[#263147] bg-[#131926] p-2 text-[#CBD5E1] hover:text-white hover:border-[#3A4969] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {screen === 'garage' && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
          <GarageScreen
            selectedCar={selectedCar}
            selectedDriver={selectedDriver}
            selectedTrack={selectedTrack}
            records={records}
            qualifiedCount={qualifiedCount}
            onSelectCar={setSelectedCar}
            onSelectDriver={setSelectedDriver}
            onSelectTrack={setSelectedTrack}
            onStartRace={handleStartRace}
          />
        </main>
      )}

      {screen === 'finished' && lastResult && (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
          <FinishModal
            result={lastResult}
            onRestart={handleStartRace}
            onBackToGarage={handleBackToGarage}
          />
        </main>
      )}

      {screen === 'racing' && (
        <main className="flex flex-1 flex-col h-[calc(100dvh-56px)] overflow-hidden">
          {/* Compact Top Race HUD */}
          <div className="border-b border-[#1E2638] bg-[#111622] px-3 py-2 sm:px-6">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div className="flex items-center gap-4 sm:gap-6">
                <div>
                  <p className="text-[10px] text-[#94A3B8]">เวลา</p>
                  <p className="font-mono text-base sm:text-lg font-bold tabular-nums text-white leading-tight">
                    {formatRaceTime(hud.elapsedMs + hud.penaltyMs)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#94A3B8]">ความเร็ว</p>
                  <p className="font-mono text-base sm:text-lg font-bold tabular-nums text-[#60A5FA] leading-tight">
                    {hud.speedKmh} <span className="text-[10px] font-normal text-[#94A3B8]">km/h</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#94A3B8]">อันดับ</p>
                  <p
                    className={`font-mono text-base sm:text-lg font-bold tabular-nums leading-tight ${
                      hud.rank <= 10 ? 'text-[#60A5FA]' : 'text-[#FB7185]'
                    }`}
                  >
                    #{hud.rank}
                    <span className="text-[10px] font-normal text-[#94A3B8]">
                      /{hud.totalRacers}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-6">
                <div className="hidden sm:block text-right">
                  <p className="text-[10px] text-[#94A3B8]">คะแนน</p>
                  <p className="font-mono text-lg font-bold tabular-nums text-white leading-tight">
                    {hud.score.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[#94A3B8]">ชน</p>
                  <p
                    className={`font-mono text-base sm:text-lg font-bold tabular-nums leading-tight ${
                      hud.hits > 0 ? 'text-[#FB7185]' : 'text-white'
                    }`}
                  >
                    {hud.hits}
                  </p>
                </div>
              </div>
            </div>

            {/* Distance Progress Bar */}
            <div className="mx-auto mt-2 max-w-6xl flex items-center gap-2.5">
              <span className="font-mono text-[10px] tabular-nums text-[#94A3B8] shrink-0">
                {hud.distanceMeters}m
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#222B3F]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#E11D48] transition-[width] duration-75"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono text-[10px] tabular-nums text-[#94A3B8] shrink-0">
                {hud.totalMeters}m
              </span>
            </div>
          </div>

          {/* Interactive 2D Racing Canvas Area */}
          <div className="relative flex-1 min-h-0 bg-[#0B0E14]">
            <RacingCanvas
              car={selectedCar}
              driver={selectedDriver}
              track={selectedTrack}
              controlsRef={controlsRef}
              soundEnabled={soundEnabled}
              raceKey={raceKey}
              paused={paused}
              onHudUpdate={setHud}
              onFinish={handleFinish}
            />

            {/* Countdown Overlay */}
            {hud.phase === 'countdown' && !paused && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div
                  key={hud.countdownValue}
                  className="animate-race-pop font-display text-8xl sm:text-9xl font-extrabold text-white drop-shadow-[0_6px_28px_rgba(225,29,72,0.65)]"
                >
                  {hud.countdownValue > 0 ? hud.countdownValue : 'GO!'}
                </div>
              </div>
            )}

            {/* Dynamic Event Callout */}
            {hud.lastEventLabel && !paused && hud.phase === 'racing' && (
              <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2">
                <div
                  className={`animate-race-pop rounded-md px-3.5 py-1.5 font-display text-lg font-bold tracking-wide text-white shadow-lg ${
                    hud.lastEventType === 'boost'
                      ? 'bg-[#2563EB]'
                      : hud.lastEventType === 'puddle'
                        ? 'bg-[#0284C7]'
                        : 'bg-[#E11D48]'
                  }`}
                >
                  {hud.lastEventLabel}
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {paused && (
              <div className="absolute inset-0 bg-[#0B0E14]/75 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-4">
                <h2 className="font-display text-4xl font-extrabold text-white">หยุดชั่วคราว</h2>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPaused(false)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#BE123C] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    เล่นต่อ
                  </button>
                  <button
                    type="button"
                    onClick={handleStartRace}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#161D2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Restart
                  </button>
                  <button
                    type="button"
                    onClick={handleBackToGarage}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#161D2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B] cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    กลับโรงรถ
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile-First Ergonomic Touch Controls (also clickable on desktop!) */}
          <div className="border-t border-[#1E2638] bg-[#0F141F] px-3 py-3 sm:px-6 sm:py-3.5">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              {/* Steering Cluster */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setControl('left', true);
                  }}
                  onPointerUp={() => setControl('left', false)}
                  onPointerLeave={() => setControl('left', false)}
                  onPointerCancel={() => setControl('left', false)}
                  aria-label="เลี้ยวซ้าย"
                  className={`touch-control flex h-14 w-16 sm:h-12 sm:w-24 items-center justify-center gap-1 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                    pressedUi.left
                      ? 'border-[#3B82F6] bg-[#2563EB] text-white'
                      : 'border-[#2B3750] bg-[#171F30] text-[#E2E8F0] hover:border-[#475569]'
                  }`}
                >
                  <ChevronLeft className="h-6 w-6" />
                  <span className="hidden sm:inline">ซ้าย</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setControl('right', true);
                  }}
                  onPointerUp={() => setControl('right', false)}
                  onPointerLeave={() => setControl('right', false)}
                  onPointerCancel={() => setControl('right', false)}
                  aria-label="เลี้ยวขวา"
                  className={`touch-control flex h-14 w-16 sm:h-12 sm:w-24 items-center justify-center gap-1 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                    pressedUi.right
                      ? 'border-[#3B82F6] bg-[#2563EB] text-white'
                      : 'border-[#2B3750] bg-[#171F30] text-[#E2E8F0] hover:border-[#475569]'
                  }`}
                >
                  <span className="hidden sm:inline">ขวา</span>
                  <ChevronRight className="h-6 w-6" />
                </button>
              </div>

              {/* Desktop Key Hint */}
              <p className="hidden md:block text-xs text-[#64748B]">
                คีย์บอร์ด: ↑ เร่ง · ← → เลี้ยว · ↓ เบรก · P หยุดชั่วคราว
              </p>

              {/* Brake / Gas Cluster */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setControl('brake', true);
                  }}
                  onPointerUp={() => setControl('brake', false)}
                  onPointerLeave={() => setControl('brake', false)}
                  onPointerCancel={() => setControl('brake', false)}
                  aria-label="เบรก"
                  className={`touch-control flex h-14 w-14 sm:h-12 sm:w-20 items-center justify-center gap-1 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    pressedUi.brake
                      ? 'border-[#64748B] bg-[#475569] text-white'
                      : 'border-[#2B3750] bg-[#171F30] text-[#CBD5E1] hover:border-[#475569]'
                  }`}
                >
                  <ChevronDown className="h-5 w-5" />
                  <span className="hidden sm:inline">เบรก</span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    setControl('gas', true);
                  }}
                  onPointerUp={() => setControl('gas', false)}
                  onPointerLeave={() => setControl('gas', false)}
                  onPointerCancel={() => setControl('gas', false)}
                  aria-label="เร่งความเร็ว"
                  className={`touch-control flex h-14 w-24 sm:h-12 sm:w-32 items-center justify-center gap-1 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                    pressedUi.gas
                      ? 'border-[#FB7185] bg-[#BE123C] text-white'
                      : 'border-[#E11D48] bg-[#E11D48] text-white hover:bg-[#BE123C]'
                  }`}
                >
                  <ChevronUp className="h-5 w-5" />
                  เร่ง
                </button>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
