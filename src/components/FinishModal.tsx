import { RotateCcw, Trophy, ArrowLeft } from 'lucide-react';
import { NATIONAL_ENTRY_FEE_THB, QUALIFY_MAX_RANK } from '../data/racingData';
import type { RaceResult } from '../types/game';
import { formatRaceTime } from '../utils/storage';

interface FinishModalProps {
  result: RaceResult;
  onRestart: () => void;
  onBackToGarage: () => void;
}

export function FinishModal({ result, onRestart, onBackToGarage }: FinishModalProps) {
  const qualified = result.qualifiedNational;

  return (
    <section className="animate-race-fade-up mx-auto w-full max-w-4xl space-y-6 pb-10">
      <div className="rounded-xl border border-[#242E42] bg-[#131926] p-6 sm:p-8">
        {/* Win / Lose Header */}
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full border ${
              qualified
                ? 'border-[#3B82F6]/50 bg-[#172554]/60 text-[#60A5FA]'
                : 'border-[#E11D48]/50 bg-[#4C0519]/50 text-[#FB7185]'
            }`}
          >
            <Trophy className="h-8 w-8" />
          </div>

          <p
            className={`mt-4 text-xs font-semibold ${
              qualified ? 'text-[#60A5FA]' : 'text-[#FB7185]'
            }`}
          >
            {result.trackName} · อันดับที่ {result.rank} / {result.leaderboard.length}
            {result.isNewBest ? ' · สถิติใหม่!' : ''}
          </p>

          <h1 className="mt-1.5 font-display text-3xl sm:text-5xl font-extrabold text-white">
            {qualified ? 'ชนะ! ผ่านเข้ารอบระดับประเทศ' : 'จบการแข่งขัน · พลาด Top 10'}
          </h1>

          <p className="mt-2 max-w-lg text-sm text-[#CBD5E1]">
            {qualified
              ? `ยินดีด้วย! คุณจบอันดับ ${result.rank} (อยู่ใน 1–${QUALIFY_MAX_RANK}) ได้สิทธิ์เข้าร่วมการแข่งขันระดับประเทศฟรี ค่าสมัคร ฿0`
              : `คุณจบอันดับ ${result.rank} จึงยังต้องเสียค่าสมัครระดับประเทศ ฿${NATIONAL_ENTRY_FEE_THB.toLocaleString()} ลองกดแข่งใหม่เพื่อทำเวลาให้ติด Top 10!`}
          </p>

          {/* Metrics Strip */}
          <div className="mt-6 grid w-full max-w-2xl grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#242E42] rounded-lg border border-[#242E42] bg-[#0D111A]">
            <div className="p-4">
              <p className="text-[11px] text-[#94A3B8]">เวลาที่ใช้ทั้งหมด</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                {formatRaceTime(result.totalTimeMs)}
              </p>
              {result.penaltyMs > 0 && (
                <p className="font-mono text-[10px] text-[#FB7185]">
                  รวมปรับ +{(result.penaltyMs / 1000).toFixed(1)}s
                </p>
              )}
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#94A3B8]">สถิติที่ดีที่สุด</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#60A5FA]">
                {formatRaceTime(
                  result.isNewBest || result.previousBestMs === null
                    ? result.totalTimeMs
                    : result.previousBestMs
                )}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#94A3B8]">คะแนน</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                {result.score.toLocaleString()}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#94A3B8]">ชนสิ่งกีดขวาง</p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                {result.hits} ครั้ง
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-2 rounded-lg bg-[#E11D48] px-6 py-3 text-sm font-bold text-white hover:bg-[#BE123C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Restart (แข่งใหม่)
            </button>
            <button
              type="button"
              onClick={onBackToGarage}
              className="inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#1A2234] px-5 py-3 text-sm font-semibold text-white hover:bg-[#242F47] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              เปลี่ยนรถ / สนาม
            </button>
          </div>
        </div>

        {/* Race Leaderboard */}
        <div className="mt-8 border-t border-[#242E42] pt-6">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="font-display text-xl font-bold text-white">ตารางอันดับการแข่งขัน</h2>
            <span className="text-xs text-[#94A3B8]">อันดับ 1–10 เข้ารอบระดับประเทศฟรี</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#242E42] text-xs text-[#94A3B8]">
                  <th className="py-2 pr-3">อันดับ</th>
                  <th className="py-2 pr-3">นักขับ</th>
                  <th className="py-2 pr-3 text-right">เวลา</th>
                  <th className="py-2 text-right">สิทธิ์ระดับประเทศ</th>
                </tr>
              </thead>
              <tbody>
                {result.leaderboard.map((row) => (
                  <tr
                    key={row.id}
                    className={`border-b ${
                      row.rank === QUALIFY_MAX_RANK
                        ? 'border-b-2 border-[#3B82F6]/60'
                        : 'border-[#1E2638]'
                    } ${row.isPlayer ? 'bg-[#172554]/55 text-white font-semibold' : 'text-[#CBD5E1]'}`}
                  >
                    <td className="py-2.5 pr-3 font-mono text-xs tabular-nums">
                      #{row.rank}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: row.carColor }}
                          aria-hidden="true"
                        />
                        {row.name}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-xs tabular-nums">
                      {formatRaceTime(row.timeMs)}
                    </td>
                    <td
                      className={`py-2.5 text-right text-xs ${
                        row.rank <= QUALIFY_MAX_RANK ? 'text-[#60A5FA]' : 'text-[#64748B]'
                      }`}
                    >
                      {row.rank <= QUALIFY_MAX_RANK
                        ? 'ฟรี ฿0'
                        : `฿${NATIONAL_ENTRY_FEE_THB.toLocaleString()}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
