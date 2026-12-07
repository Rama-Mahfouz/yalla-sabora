import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  RotateCcw,
  Users,
  AlertCircle,
} from 'lucide-react';
import type {
  PublicBoardState,
  PublicQueueItem,
  StationId,
} from '../shared/types';

interface StationBoardProps {
  board: PublicBoardState | null;
  onResetScenario: () => Promise<void>;
  isResetting: boolean;
}

type FilterOption = 'all' | StationId;

function SeatBlocks({ booked }: { booked: number }) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${booked} من 4 مقاعد محجوزة`}
    >
      {[1, 2, 3, 4].map((slot) => (
        <span
          key={slot}
          className={`h-2.5 w-4 rounded-xs transition-colors ${
            slot <= booked
              ? booked >= 4
                ? 'bg-emerald-700'
                : 'bg-amber-600'
              : 'bg-slate-200'
          }`}
        />
      ))}
    </div>
  );
}

function StatusLabel({ item }: { item: PublicQueueItem }) {
  if (item.status === 'ready') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
        <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
        <span>مكتمل وجاهز للانطلاق</span>
      </span>
    );
  }
  if (item.status === 'filling') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
        <Clock className="h-4 w-4 text-amber-600 shrink-0" />
        <span>
          قيد التعبئة لرحلة {item.targetTime}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
      <Clock className="h-4 w-4 text-slate-400 shrink-0" />
      <span>في الانتظار</span>
    </span>
  );
}

export function StationBoard({
  board,
  onResetScenario,
  isResetting,
}: StationBoardProps) {
  const [filter, setFilter] = useState<FilterOption>('all');

  if (!board) {
    return (
      <section id="stations-board" className="py-10">
        <div className="grid gap-6 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      </section>
    );
  }

  const visibleStationIds: StationId[] =
    filter === 'all' ? ['sinaa', 'zaytouna', 'hurriya'] : [filter];

  return (
    <section id="stations-board" className="scroll-mt-20 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            لوحة طوابير المواقف المباشرة
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            متابعة فورية لترتيب السائقين وحالة امتلاء المقاعد في مواقف الصبورة وجسر الحرية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: 'جميع المواقف' },
                { id: 'sinaa', label: 'موقف الصناعة' },
                { id: 'zaytouna', label: 'دوار الزيتونة' },
                { id: 'hurriya', label: 'تحت جسر الحرية' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onResetScenario}
            disabled={isResetting}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isResetting ? 'جارٍ الضبط...' : 'إعادة ضبط السيناريو'}</span>
          </button>
        </div>
      </div>

      <div
        className={`mt-6 grid gap-6 ${
          visibleStationIds.length === 1 ? 'grid-cols-1' : 'lg:grid-cols-3'
        }`}
      >
        {visibleStationIds.map((sid) => {
          const snap = board.stations[sid];
          const { station, intakeQueue, readyToDepart, waitingPassengersCount, recentlyDepartedCount } =
            snap;

          return (
            <div
              key={sid}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {station.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span>{station.directionLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{station.hoursLabel}</span>
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                      {intakeQueue.length}
                    </span>
                    <p className="text-[11px] text-slate-500">بالدور</p>
                  </div>
                </div>
              </div>

              {readyToDepart.length > 0 && (
                <div className="border-b border-emerald-100 bg-emerald-50/70 px-6 py-3.5">
                  <p className="text-xs font-semibold text-emerald-900">
                    جاهز للانطلاق الفوري (مكتمل 4/4)
                  </p>
                  <div className="mt-2 space-y-2">
                    {readyToDepart.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <span className="font-semibold text-slate-900">
                            {item.driverName}
                          </span>
                          <span className="mx-1.5 text-slate-400">·</span>
                          <span className="text-xs text-slate-600">
                            رحلة <span className="font-mono tabular-nums">{item.targetTime}</span>
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <SeatBlocks booked={item.bookedSeats} />
                          <span className="font-mono text-xs font-semibold tabular-nums text-emerald-800">
                            4/4
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex-1 divide-y divide-slate-100 px-6">
                {intakeQueue.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <AlertCircle className="h-6 w-6 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      لا يوجد سائقون في الطابور حالياً
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {station.queueRule}
                    </p>
                  </div>
                ) : (
                  intakeQueue.map((item) => (
                    <div key={item.id} className="py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-baseline gap-2.5 min-w-0">
                          <span className="font-mono text-base font-bold tabular-nums text-emerald-700 shrink-0">
                            #{item.rank}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {item.driverName}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {item.carPlate}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-2">
                            <SeatBlocks booked={item.bookedSeats} />
                            <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                              {item.bookedSeats}/4
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <StatusLabel item={item} />
                        {item.passengerSummary.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Users className="h-3.5 w-3.5" />
                            <span>
                              {item.passengerSummary
                                .map((p) => `${p.firstName} (${p.seats})`)
                                .join(' · ')}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 text-xs text-slate-500">
                <span>
                  {waitingPassengersCount > 0 ? (
                    <span className="font-semibold text-amber-700">
                      <span className="font-mono tabular-nums">{waitingPassengersCount}</span> طلب بانتظار سائق
                    </span>
                  ) : (
                    'لا توجد طلبات معلقة'
                  )}
                </span>
                <span>
                  انطلق اليوم:{' '}
                  <span className="font-mono font-semibold tabular-nums text-slate-700">
                    {recentlyDepartedCount}
                  </span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
