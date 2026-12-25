import { CloudRain, CloudLightning, Sun, Play, Trophy } from 'lucide-react';
import {
  CARS,
  DRIVERS,
  NATIONAL_ENTRY_FEE_THB,
  QUALIFY_MAX_RANK,
  TRACKS,
} from '../data/racingData';
import type { CarModel, DriverCharacter, TrackConfig } from '../types/game';
import { formatRaceTime, type TrackRecordsMap } from '../utils/storage';
import { CarPreview, DriverAvatar } from './DriverAvatar';

interface GarageScreenProps {
  selectedCar: CarModel;
  selectedDriver: DriverCharacter;
  selectedTrack: TrackConfig;
  records: TrackRecordsMap;
  qualifiedCount: number;
  onSelectCar: (car: CarModel) => void;
  onSelectDriver: (driver: DriverCharacter) => void;
  onSelectTrack: (track: TrackConfig) => void;
  onStartRace: () => void;
}

function WeatherIcon({ weather }: { weather: TrackConfig['weather'] }) {
  if (weather === 'storm') return <CloudLightning className="h-4 w-4 text-[#60A5FA]" />;
  if (weather === 'rain') return <CloudRain className="h-4 w-4 text-[#60A5FA]" />;
  return <Sun className="h-4 w-4 text-[#FBBF24]" />;
}

export function GarageScreen({
  selectedCar,
  selectedDriver,
  selectedTrack,
  records,
  qualifiedCount,
  onSelectCar,
  onSelectDriver,
  onSelectTrack,
  onStartRace,
}: GarageScreenProps) {
  return (
    <div className="animate-race-fade-up mx-auto w-full max-w-6xl space-y-8 pb-28 sm:pb-12">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#242E42] bg-[#111622]">
        <img
          src="/src/assets/images/apex_garage_hero_1798195113972.jpg"
          alt="Modern dark racing garage with blue and red strip lights"
          referrerPolicy="no-referrer"
          className="h-48 sm:h-60 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/60 to-transparent flex flex-col justify-end p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#93C5FD]">
                National Qualifier · Top 1–{QUALIFY_MAX_RANK} ค่าสมัครฟรี (ปกติ ฿
                {NATIONAL_ENTRY_FEE_THB.toLocaleString()})
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                Apex Sprint GP
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-[#CBD5E1]">
                เลือกนักขับตัวการ์ตูน รถแข่งคู่ใจ และสนามฝนตกถนนลื่น แล้วซิ่งหลบกรวย ยางรถยนต์
                และแอ่งน้ำเข้าเส้นชัยให้เร็วที่สุด
              </p>
            </div>

            {qualifiedCount > 0 && (
              <div className="flex items-center gap-2 text-xs text-[#E2E8F0] shrink-0">
                <Trophy className="h-4 w-4 text-[#FBBF24]" />
                <span className="font-mono tabular-nums">
                  ผ่านรอบคัดเลือกแล้ว {qualifiedCount} ครั้ง
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Step 1: Select Cartoon Driver */}
      <section>
        <div className="flex items-baseline justify-between mb-3.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            01. เลือกนักขับตัวการ์ตูน
          </h2>
          <span className="text-xs text-[#94A3B8]">มีโบนัสทักษะเฉพาะตัว</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {DRIVERS.map((driver) => {
            const active = driver.id === selectedDriver.id;
            return (
              <button
                key={driver.id}
                type="button"
                onClick={() => onSelectDriver(driver)}
                className={`flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  active
                    ? 'border-[#3B82F6] bg-[#162136]'
                    : 'border-[#242E42] bg-[#131926] hover:border-[#3A4763]'
                }`}
              >
                <div className="flex w-full items-center gap-3">
                  <DriverAvatar
                    species={driver.species}
                    helmetColor={driver.helmetColor}
                    furColor={driver.furColor}
                    accentColor={driver.accentColor}
                    size={50}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white text-sm sm:text-base">
                      {driver.name}
                    </p>
                    <p className="truncate text-xs text-[#94A3B8]">{driver.nickname}</p>
                  </div>
                </div>
                <p
                  className={`text-xs font-medium ${
                    active ? 'text-[#93C5FD]' : 'text-[#CBD5E1]'
                  }`}
                >
                  {driver.perkLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 2: Select Car Model */}
      <section>
        <div className="flex items-baseline justify-between mb-3.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            02. เลือกรถแข่ง
          </h2>
          <span className="text-xs text-[#94A3B8]">ความเร็วและแรงเกาะถนนต่างกัน</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {CARS.map((car) => {
            const active = car.id === selectedCar.id;
            return (
              <button
                key={car.id}
                type="button"
                onClick={() => onSelectCar(car)}
                className={`flex flex-col rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] ${
                  active
                    ? 'border-[#E11D48] bg-[#211520]'
                    : 'border-[#242E42] bg-[#131926] hover:border-[#3A4763]'
                }`}
              >
                <div className="flex w-full items-center justify-center rounded-lg bg-[#0D111A] py-3 border border-[#1E2638]">
                  <CarPreview car={car} width={116} height={58} />
                </div>

                <div className="mt-3 flex w-full items-baseline justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-white truncate">{car.name}</h3>
                  <span className="font-mono text-xs tabular-nums text-[#94A3B8] shrink-0">
                    {car.maxSpeedKmh} km/h
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#94A3B8] leading-snug min-h-[32px]">
                  {car.subtitle}
                </p>

                <div className="mt-3 w-full space-y-2 border-t border-[#20293D] pt-3">
                  <StatBar label="ความเร็ว" value={car.statSpeed} color="#E11D48" />
                  <StatBar label="อัตราเร่ง" value={car.statAccel} color="#3B82F6" />
                  <StatBar label="เกาะถนนเปียก" value={car.statGrip} color="#94A3B8" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 3: Select Track & Difficulty */}
      <section>
        <div className="flex items-baseline justify-between mb-3.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            03. เลือกสนามแข่งและระดับความยาก
          </h2>
          <span className="text-xs text-[#94A3B8]">บันทึกเวลาดีที่สุดไว้ในเครื่อง</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TRACKS.map((track) => {
            const active = track.id === selectedTrack.id;
            const rec = records[track.id];
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track)}
                className={`group overflow-hidden rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                  active
                    ? 'border-[#3B82F6] bg-[#162136]'
                    : 'border-[#242E42] bg-[#131926] hover:border-[#3A4763]'
                }`}
              >
                <div className="relative h-28 w-full overflow-hidden bg-[#0E131D]">
                  {track.weather !== 'clear' ? (
                    <img
                      src="/src/assets/images/apex_rain_track_1798195113888.jpg"
                      alt={`${track.name} wet circuit`}
                      referrerPolicy="no-referrer"
                      className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                        track.isNight ? 'brightness-75 contrast-125' : 'brightness-95'
                      }`}
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-[#1E293B] via-[#273449] to-[#0F172A] flex items-center justify-center">
                      <div className="flex gap-2 opacity-60">
                        <div className="h-16 w-4 -skew-x-12 bg-[#E11D48]" />
                        <div className="h-16 w-4 -skew-x-12 bg-[#F8FAFC]" />
                        <div className="h-16 w-4 -skew-x-12 bg-[#E11D48]" />
                        <div className="h-16 w-4 -skew-x-12 bg-[#F8FAFC]" />
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs text-white">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <WeatherIcon weather={track.weather} />
                      {track.weatherLabel}
                    </span>
                    <span className="font-mono tabular-nums text-[#CBD5E1]">
                      {track.lengthMeters.toLocaleString()}m
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-bold text-white">{track.name}</h3>
                    <span className="text-xs font-medium text-[#93C5FD] shrink-0">
                      {track.difficultyLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">{track.subtitle}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-[#222B3F] pt-2.5 text-xs">
                    <span className="text-[#94A3B8]">สถิติที่ดีที่สุด</span>
                    <span className="font-mono font-semibold tabular-nums text-white">
                      {rec ? formatRaceTime(rec.bestTimeMs) : 'ยังไม่มีสถิติ'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Launch Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#242E42] bg-[#0B0E14]/95 backdrop-blur-md p-3.5 sm:static sm:rounded-xl sm:border sm:bg-[#131926] sm:p-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="min-w-0 text-xs sm:text-sm">
            <p className="truncate font-semibold text-white">
              {selectedDriver.name} · {selectedCar.name}
            </p>
            <p className="truncate text-[#94A3B8]">
              {selectedTrack.name} · {selectedTrack.difficultyLabel} · {selectedTrack.weatherLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onStartRace}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-6 sm:px-8 py-3 text-sm sm:text-base font-bold text-white hover:bg-[#BE123C] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14]"
          >
            <Play className="h-4 w-4 fill-current" />
            Start Race
          </button>
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-2.5 text-[11px]">
      <span className="w-20 text-[#94A3B8] shrink-0">{label}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#212A3E]">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-7 text-right font-mono tabular-nums text-[#CBD5E1]">{value}</span>
    </div>
  );
}
