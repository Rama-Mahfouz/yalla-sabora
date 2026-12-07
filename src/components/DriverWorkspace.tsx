import { useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Clock,
  Navigation,
  Phone,
  Users,
  LogOut,
} from 'lucide-react';
import { STATIONS } from '../shared/types';
import type {
  Direction,
  DriverWorkspaceData,
  PublicBoardState,
  StationId,
  User,
} from '../shared/types';

interface DriverWorkspaceProps {
  user: User;
  workspace: DriverWorkspaceData;
  board: PublicBoardState | null;
  onJoinQueue: (stationId: StationId) => Promise<void>;
  onDepart: (queueEntryId: string) => Promise<void>;
  onComplete: (queueEntryId: string) => Promise<void>;
  onWithdraw: (queueEntryId: string) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  notice: string | null;
}

export function DriverWorkspace({
  user,
  workspace,
  board,
  onJoinQueue,
  onDepart,
  onComplete,
  onWithdraw,
  isSubmitting,
  error,
  notice,
}: DriverWorkspaceProps) {
  const [direction, setDirection] = useState<Direction>('outbound');
  const [stationId, setStationId] = useState<StationId>('sinaa');
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);

  const { activeEntry, queueRank, passengers, recentTrips } = workspace;

  function handleDirectionChange(nextDir: Direction) {
    setDirection(nextDir);
    if (nextDir === 'outbound') {
      setStationId('sinaa');
    } else {
      setStationId('hurriya');
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            لوحة السائق · {user.carPlate || 'تكسي الصبورة'}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            مرحباً {user.name} — إدارة الدور والركاب
          </h2>
        </div>
        <div className="font-mono text-xs tabular-nums text-slate-500">
          {user.phone}
        </div>
      </div>

      {notice && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {activeEntry ? (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:grid-cols-4 sm:p-6">
            <div>
              <p className="text-xs text-slate-500">الموقف والاتجاه</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {STATIONS[activeEntry.stationId].name}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {STATIONS[activeEntry.stationId].directionLabel}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">ترتيبك في الدور</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                {activeEntry.status === 'ready'
                  ? 'مكتمل'
                  : activeEntry.status === 'departed'
                  ? 'منطلق'
                  : queueRank
                  ? `#${queueRank}`
                  : '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {activeEntry.status === 'waiting'
                  ? 'في الانتظار لأول راكب'
                  : activeEntry.status === 'filling'
                  ? 'قيد تجميع الركاب'
                  : activeEntry.status === 'ready'
                  ? 'جاهز للانطلاق الفوري'
                  : 'الرحلة على الطريق'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">توقيت الرحلة المجمع</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {activeEntry.targetTime ?? '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {activeEntry.targetTime
                  ? 'الربط ضمن نافذة ±15 دقيقة'
                  : 'يتحدد عند أول حجز'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">المقاعد المحجوزة</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {activeEntry.bookedSeats}/4
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((slot) => (
                  <div
                    key={slot}
                    className={`h-2 rounded-xs ${
                      slot <= activeEntry.bookedSeats
                        ? activeEntry.bookedSeats >= 4
                          ? 'bg-emerald-700'
                          : 'bg-amber-600'
                        : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                <Users className="h-4 w-4 text-emerald-700" />
                <span>قائمة الركاب المحجوزين معك ({activeEntry.bookedSeats}/4)</span>
              </h3>
            </div>

            {passengers.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center">
                <Clock className="mx-auto h-6 w-6 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-700">
                  بانتظار تسجيل أول راكب على {STATIONS[activeEntry.stationId].name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  أنت في الطابور حسب أسبقيتك، وسيتم ربط الركاب بك تلقائياً دون الحاجة للدوران في الشوارع.
                </p>
              </div>
            ) : (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-right text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">الراكب</th>
                      <th className="px-4 py-3 font-semibold">رقم الموبايل</th>
                      <th className="px-4 py-3 font-semibold">الموعد</th>
                      <th className="px-4 py-3 font-semibold text-left">المقاعد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {passengers.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {p.passengerName}
                          {p.reassignedFromDriver && (
                            <span className="mr-2 text-[11px] font-normal text-amber-700">
                              (منقول من {p.reassignedFromDriver})
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <a
                            href={`tel:${p.passengerPhone}`}
                            dir="ltr"
                            className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-emerald-700 hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>{p.passengerPhone}</span>
                          </a>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-700">
                          {p.requestedTime}
                        </td>
                        <td className="px-4 py-3 text-left font-mono font-bold tabular-nums text-slate-900">
                          {p.seats}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            {activeEntry.status === 'departed' ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onComplete(activeEntry.id)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>إنهاء الرحلة (للتسجيل في دور جديد)</span>
              </button>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  {activeEntry.status === 'ready' && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => onDepart(activeEntry.id)}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Navigation className="h-4 w-4" />
                      <span>تم الانطلاق (4/4)</span>
                    </button>
                  )}

                  {activeEntry.status === 'filling' && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => onDepart(activeEntry.id)}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-600 px-6 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <Navigation className="h-4 w-4" />
                      <span>
                        انطلق الآن بالعدد الحالي ({activeEntry.bookedSeats}/4)
                      </span>
                    </button>
                  )}
                </div>

                {!confirmWithdraw ? (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setConfirmWithdraw(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>انسحاب من الدور</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-900">
                    <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                    <span>
                      {activeEntry.bookedSeats > 0
                        ? 'سيتم نقل جميع الركاب تلقائياً للسائق التالي في الدور. تأكيد؟'
                        : 'تأكيد الانسحاب من الطابور؟'}
                    </span>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={async () => {
                        setConfirmWithdraw(false);
                        await onWithdraw(activeEntry.id);
                      }}
                      className="rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white hover:bg-red-800 cursor-pointer"
                    >
                      نعم، انسحاب
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWithdraw(false)}
                      className="rounded-lg bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      تراجع
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              1. اختر مسار العمل الحالي
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2 rounded-xl bg-slate-100 p-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleDirectionChange('outbound')}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  direction === 'outbound'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ذهاب: الصبورة ➔ دمشق
              </button>
              <button
                type="button"
                onClick={() => handleDirectionChange('return')}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  direction === 'return'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                عودة: دمشق (تحت جسر الحرية) ➔ الصبورة
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              2. حدد موقف التواجد الحالي
            </label>
            {direction === 'outbound' ? (
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {(['sinaa', 'zaytouna'] as const).map((sid) => {
                  const snap = board?.stations[sid];
                  const queueLen = snap?.intakeQueue.length ?? 0;
                  const waitingPsg = snap?.waitingPassengersCount ?? 0;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setStationId(sid)}
                      className={`flex min-h-[76px] items-center justify-between rounded-xl border p-4 text-right transition-colors cursor-pointer ${
                        stationId === sid
                          ? 'border-emerald-700 bg-emerald-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {STATIONS[sid].name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {STATIONS[sid].hoursLabel}
                        </p>
                      </div>
                      <div className="text-left">
                        <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                          الدور القادم #{queueLen + 1}
                        </p>
                        {waitingPsg > 0 && (
                          <p className="text-[11px] font-semibold text-amber-700">
                            {waitingPsg} ركاب بالانتظار
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-700 bg-emerald-50/70 p-4">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {STATIONS.hurriya.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {STATIONS.hurriya.hoursLabel} · {STATIONS.hurriya.queueRule}
                  </p>
                </div>
                <div className="text-left">
                  <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    الدور القادم #
                    {(board?.stations.hurriya.intakeQueue.length ?? 0) + 1}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Car className="h-4 w-4 text-slate-400" />
              <span>
                التسجيل يمنحك ترتيباً عادلاً (#1، #2...) حسب أسبقية الوصول.
              </span>
            </div>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onJoinQueue(stationId)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isSubmitting
                  ? 'جارٍ التسجيل...'
                  : direction === 'return'
                  ? 'تسجيل في دور العودة'
                  : 'تسجيل في الدور'}
              </span>
            </button>
          </div>
        </div>
      )}

      {recentTrips.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-700">
            سجل رحلاتك الأخيرة
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {recentTrips.map((trip) => (
              <div
                key={trip.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs text-slate-600"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900">
                    {STATIONS[trip.stationId].name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <span className="font-mono tabular-nums">{trip.bookedSeats}/4</span> ركاب
                  </span>
                  {trip.targetTime && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{trip.targetTime}</span>
                    </>
                  )}
                </div>
                <span
                  className={
                    trip.status === 'completed'
                      ? 'font-medium text-emerald-700'
                      : 'text-slate-500'
                  }
                >
                  {trip.status === 'completed' ? 'رحلة منجزة' : 'انسحاب من الدور'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
