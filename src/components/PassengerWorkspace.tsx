import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Users,
  XCircle,
} from 'lucide-react';
import { checkAvailability } from '../api';
import { STATIONS } from '../shared/types';
import type {
  BalanceSuggestion,
  Direction,
  PassengerWorkspaceData,
  PublicBoardState,
  StationId,
  User,
} from '../shared/types';

interface PassengerWorkspaceProps {
  user: User;
  workspace: PassengerWorkspaceData;
  board: PublicBoardState | null;
  onCreateRequest: (payload: {
    stationId: StationId;
    requestedTime: string;
    seats: number;
  }) => Promise<void>;
  onCancelRequest: (requestId: string) => Promise<void>;
  onSwitchStation: (requestId: string, stationId: StationId) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
  notice: string | null;
}

const OUTBOUND_PRESETS = ['08:55', '09:00', '09:05', '10:30', '14:00'];
const RETURN_PRESETS = ['13:00', '16:30', '18:00', '21:15'];

export function PassengerWorkspace({
  user,
  workspace,
  board,
  onCreateRequest,
  onCancelRequest,
  onSwitchStation,
  isSubmitting,
  error,
  notice,
}: PassengerWorkspaceProps) {
  const [direction, setDirection] = useState<Direction>('outbound');
  const [stationId, setStationId] = useState<StationId>('sinaa');
  const [requestedTime, setRequestedTime] = useState('09:00');
  const [seats, setSeats] = useState(1);
  const [liveSuggestion, setLiveSuggestion] = useState<BalanceSuggestion>({
    hasAlternative: false,
  });

  const { activeRequest, assignedDriver, balanceSuggestion, recentRequests } =
    workspace;

  useEffect(() => {
    if (direction === 'outbound') {
      if (stationId === 'hurriya') setStationId('sinaa');
      if (requestedTime === '16:30' || requestedTime === '21:15') {
        setRequestedTime('09:00');
      }
    } else {
      setStationId('hurriya');
      if (requestedTime === '09:00' || requestedTime === '08:55' || requestedTime === '09:05') {
        setRequestedTime('16:30');
      }
    }
  }, [direction, stationId, requestedTime]);

  useEffect(() => {
    if (activeRequest) return;
    let cancelled = false;
    checkAvailability(stationId, requestedTime, seats)
      .then((res) => {
        if (!cancelled) setLiveSuggestion(res);
      })
      .catch(() => {
        if (!cancelled) setLiveSuggestion({ hasAlternative: false });
      });
    return () => {
      cancelled = true;
    };
  }, [stationId, requestedTime, seats, activeRequest, board?.updatedAt]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onCreateRequest({ stationId, requestedTime, seats });
  }

  const timePresets =
    direction === 'outbound' ? OUTBOUND_PRESETS : RETURN_PRESETS;
  const activeStation = activeRequest
    ? STATIONS[activeRequest.stationId]
    : STATIONS[stationId];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <p className="text-xs font-medium text-emerald-700">
            واجهة الراكب · {user.phone}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            أهلاً {user.name} — احجز مقعدك في الدور
          </h2>
        </div>
        <div className="text-left text-xs text-slate-500">
          مطابقة ذكية ضمن نافذة <span className="font-mono font-semibold text-slate-800">±15</span> دقيقة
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

      {activeRequest ? (
        <div className="mt-6 space-y-5">
          {activeRequest.reassignedFromDriver && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
              <div>
                <p className="font-semibold">
                  تم نقل حجزك تلقائياً إلى السائق التالي في الدور
                </p>
                <p className="mt-0.5 text-xs text-amber-900">
                  انسحب السائق ({activeRequest.reassignedFromDriver}) لظرف طارئ، وقام النظام بنقل مقعدك بنفس ترتيبك دون أن تخسر دورك.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                  <span>{activeStation.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeStation.directionLabel}</span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                  {activeRequest.status === 'departed'
                    ? 'رحلتك قيد التنفيذ الآن'
                    : activeRequest.status === 'matched' &&
                      assignedDriver?.status === 'ready'
                    ? 'التكسي مكتمل وجاهز للانطلاق'
                    : activeRequest.status === 'matched'
                    ? 'تم ربط حجزك مع أول سائق متاح في الدور'
                    : 'طلبك في قائمة الانتظار بانتظار توفر سائق'}
                </h3>
              </div>

              <div className="text-left">
                <span className="font-mono text-2xl font-bold tabular-nums text-emerald-700">
                  {activeRequest.requestedTime}
                </span>
                <p className="text-xs text-slate-500">
                  المقاعد المحجوزة:{' '}
                  <span className="font-mono font-semibold tabular-nums text-slate-800">
                    {activeRequest.seats}
                  </span>
                </p>
              </div>
            </div>

            {assignedDriver ? (
              <div className="mt-5 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">السائق والمركبة</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {assignedDriver.driverName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {assignedDriver.carPlate}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">رقم هاتف السائق</p>
                  <a
                    href={`tel:${assignedDriver.driverPhone}`}
                    dir="ltr"
                    className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums text-emerald-700 hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>{assignedDriver.driverPhone}</span>
                  </a>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {assignedDriver.queueRank
                      ? `ترتيب التكسي في الدور: #${assignedDriver.queueRank}`
                      : assignedDriver.status === 'ready'
                      ? 'خارج الانتظار · مكتمل 4/4'
                      : 'الرحلة انطلقت'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">اكتمال المقاعد</p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
                      {assignedDriver.bookedSeats}/4
                    </span>
                    <span className="text-xs text-slate-600">
                      {assignedDriver.targetTime
                        ? `· موعد التجمع ${assignedDriver.targetTime}`
                        : ''}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((slot) => (
                      <div
                        key={slot}
                        className={`h-2 rounded-xs ${
                          slot <= assignedDriver.bookedSeats
                            ? assignedDriver.bookedSeats >= 4
                              ? 'bg-emerald-700'
                              : 'bg-amber-600'
                            : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 border-t border-slate-200 pt-4 text-sm text-slate-600">
                لا يوجد سائق متاح حالياً في {activeStation.name} ضمن هذا التوقيت. سيبقى طلبك محفوظاً وسيتم ربطك تلقائياً فور تسجيل أي سائق في الدور.
              </div>
            )}

            {activeRequest.status === 'waiting_driver' &&
              balanceSuggestion.hasAlternative &&
              balanceSuggestion.alternativeStationId && (
                <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-amber-950">
                    <p className="font-semibold">
                      تنبيه التوازن: يوجد تكسي متاح الآن في{' '}
                      {balanceSuggestion.alternativeStationName}
                    </p>
                    <p className="mt-0.5 text-xs text-amber-900">
                      السائق #{balanceSuggestion.firstDriverRank} (
                      {balanceSuggestion.firstDriverName}) متاح بعدد{' '}
                      <span className="font-mono tabular-nums">
                        {balanceSuggestion.firstDriverSeats}/4
                      </span>{' '}
                      مقاعد محجوزة.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      onSwitchStation(
                        activeRequest.id,
                        balanceSuggestion.alternativeStationId!
                      )
                    }
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span>
                      التبديل إلى {balanceSuggestion.alternativeStationName}
                    </span>
                  </button>
                </div>
              )}

            {(activeRequest.status === 'matched' ||
              activeRequest.status === 'waiting_driver') && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Users className="h-4 w-4 text-slate-400" />
                  <span>
                    في حال تعذر سفرك، يمكنك إلغاء الحجز لإتاحة المقعد فوراً لراكب آخر.
                  </span>
                </span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onCancelRequest(activeRequest.id)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  <span>إلغاء الحجز</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              1. اختر اتجاه الرحلة
            </label>
            <div className="mt-2 grid grid-cols-1 gap-2 rounded-xl bg-slate-100 p-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setDirection('outbound')}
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
                onClick={() => setDirection('return')}
                className={`min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  direction === 'return'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                عودة: دمشق (جسر الحرية) ➔ الصبورة
              </button>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                2. نقطة الانطلاق (الموقف)
              </label>
              {direction === 'outbound' ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['sinaa', 'zaytouna'] as const).map((sid) => {
                    const count =
                      board?.stations[sid].intakeQueue.length ?? 0;
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => setStationId(sid)}
                        className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-right transition-colors cursor-pointer ${
                          stationId === sid
                            ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-sm font-semibold">
                          {STATIONS[sid].name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          <span className="font-mono tabular-nums">{count}</span> تكسي بالدور
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-2 flex min-h-[54px] flex-col justify-center rounded-xl border border-emerald-700 bg-emerald-50/70 px-3.5 py-2">
                  <span className="text-sm font-semibold text-emerald-950">
                    {STATIONS.hurriya.name}
                  </span>
                  <span className="text-[11px] text-slate-600">
                    {STATIONS.hurriya.hoursLabel}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="passenger-time"
                className="block text-sm font-medium text-slate-700"
              >
                3. {direction === 'outbound' ? 'موعد الخروج من المنزل' : 'موعد الوصول للجسر'}
              </label>
              <input
                id="passenger-time"
                type="time"
                required
                value={requestedTime}
                onChange={(e) => setRequestedTime(e.target.value)}
                className="mt-2 block w-full min-h-[54px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-base font-semibold tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {timePresets.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setRequestedTime(t)}
                    className={`rounded-md px-2 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                      requestedTime === t
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                4. عدد المقاعد المطلوبة
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSeats(num)}
                    className={`min-h-[54px] rounded-xl border font-mono text-base font-bold tabular-nums transition-colors cursor-pointer ${
                      seats === num
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                أوقات عمل الموقف: {STATIONS[stationId].hoursLabel}
              </p>
            </div>
          </div>

          {liveSuggestion.hasAlternative && liveSuggestion.alternativeStationId && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-sm text-amber-950">
                <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <p className="font-semibold">
                    تنبيه التوازن: لا يوجد تكسي متاح حالياً في{' '}
                    {STATIONS[stationId].name}
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900">
                    يوجد تكسي متاح في{' '}
                    <span className="font-semibold">
                      {liveSuggestion.alternativeStationName}
                    </span>{' '}
                    (الدور #{liveSuggestion.firstDriverRank} · السائق{' '}
                    {liveSuggestion.firstDriverName} ·{' '}
                    <span className="font-mono tabular-nums">
                      {liveSuggestion.firstDriverSeats}/4
                    </span>
                    ).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setStationId(liveSuggestion.alternativeStationId!)
                }
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>التبديل إلى {liveSuggestion.alternativeStationName}</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Car className="h-4 w-4 text-slate-400" />
              <span>
                يربطك النظام تلقائياً بأقدم تكسي في {STATIONS[stationId].name} ضمن ±15 دقيقة.
              </span>
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {isSubmitting ? 'جارٍ تثبيت الطلب...' : 'تثبيت الحجز والربط بالدور'}
              </span>
            </button>
          </div>
        </form>
      )}

      {recentRequests.length > 0 && (
        <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-semibold text-slate-700">
            سجل طلباتك السابقة
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {recentRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs text-slate-600"
              >
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-medium text-slate-900">
                    {STATIONS[req.stationId].name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{req.requestedTime}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <span className="font-mono tabular-nums">{req.seats}</span> مقعد
                  </span>
                </div>
                <span
                  className={
                    req.status === 'completed'
                      ? 'font-medium text-emerald-700'
                      : 'text-slate-500'
                  }
                >
                  {req.status === 'completed' ? 'رحلة مكتملة' : 'ملغى'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
