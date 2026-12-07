import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cancelPassengerRequest,
  completeDriverTrip,
  createPassengerRequest,
  departDriverTaxi,
  fetchMyWorkspace,
  fetchPublicBoard,
  joinDriverQueue,
  loginUser,
  logoutUser,
  resetMorningScenario,
  switchPassengerStation,
  withdrawDriverQueue,
} from './api';
import { AuthPanel } from './components/AuthPanel';
import { DriverWorkspace } from './components/DriverWorkspace';
import { Header } from './components/Header';
import { PassengerWorkspace } from './components/PassengerWorkspace';
import { RouteCorridorSection } from './components/RouteCorridorSection';
import { StationBoard } from './components/StationBoard';
import type {
  DriverWorkspaceData,
  PassengerWorkspaceData,
  PublicBoardState,
  StationId,
  User,
  UserRole,
} from './shared/types';

export default function App() {
  const [board, setBoard] = useState<PublicBoardState | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [driverWorkspace, setDriverWorkspace] =
    useState<DriverWorkspaceData | null>(null);
  const [passengerWorkspace, setPassengerWorkspace] =
    useState<PassengerWorkspaceData | null>(null);

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [imgError, setImgError] = useState(false);

  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  const refreshWorkspace = useCallback(async (activeToken: string | null) => {
    if (!activeToken) return;
    try {
      const res = await fetchMyWorkspace(activeToken);
      setUser(res.user);
      if (res.role === 'driver') {
        setDriverWorkspace(res.workspace);
        setPassengerWorkspace(null);
      } else {
        setPassengerWorkspace(res.workspace);
        setDriverWorkspace(null);
      }
    } catch {
      // Session expired or cleared
    }
  }, []);

  // Initial state load + WebSocket real-time synchronization
  useEffect(() => {
    let active = true;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;

    fetchPublicBoard()
      .then((initial) => {
        if (active) setBoard(initial);
      })
      .catch(() => {});

    function connectWebSocket() {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.board) {
            setBoard(msg.board as PublicBoardState);
          }
          if (msg.type !== 'board:init' && tokenRef.current) {
            void refreshWorkspace(tokenRef.current);
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onclose = () => {
        if (active) {
          reconnectTimer = window.setTimeout(connectWebSocket, 2000);
        }
      };
    }

    connectWebSocket();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [refreshWorkspace]);

  async function handleLogin(payload: {
    name: string;
    phone: string;
    role: UserRole;
    carPlate?: string;
  }) {
    setAuthLoading(true);
    setAuthError(null);
    setActionError(null);
    setActionNotice(null);
    try {
      const session = await loginUser(payload);
      setToken(session.token);
      setUser(session.user);
      await refreshWorkspace(session.token);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'تعذر تسجيل الدخول.'
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleHeaderAction() {
    if (user && token) {
      await logoutUser(token).catch(() => {});
      setToken(null);
      setUser(null);
      setDriverWorkspace(null);
      setPassengerWorkspace(null);
      setActionError(null);
      setActionNotice(null);
    } else {
      const el = document.getElementById('workspace-section');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  async function handleResetScenario() {
    setIsResetting(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await resetMorningScenario();
      setBoard(res.board);
      if (token) {
        await refreshWorkspace(token);
      }
      setActionNotice('تمت إعادة ضبط طوابير الصباح التجريبية بنجاح.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر إعادة ضبط السيناريو.'
      );
    } finally {
      setIsResetting(false);
    }
  }

  // Driver Handlers
  async function handleJoinQueue(stationId: StationId) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await joinDriverQueue(token, stationId);
      setDriverWorkspace(res.workspace);
      setActionNotice('تم تسجيلك في الدور بنجاح.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر التسجيل في الدور.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDepart(queueEntryId: string) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await departDriverTaxi(token, queueEntryId);
      setDriverWorkspace(res.workspace);
      setActionNotice('تم تسجيل انطلاق الرحلة بالتوفيق والسلامة.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تسجيل الانطلاق.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCompleteTrip(queueEntryId: string) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await completeDriverTrip(token, queueEntryId);
      setDriverWorkspace(res.workspace);
      setActionNotice('تم إنهاء الرحلة بنجاح. يمكنك الآن التسجيل في دور العودة أو الذهاب.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر إنهاء الرحلة.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleWithdraw(queueEntryId: string) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await withdrawDriverQueue(token, queueEntryId);
      setDriverWorkspace(res.workspace);
      if (res.reassignedCount > 0) {
        setActionNotice(
          `تم انسحابك من الدور ونقل ${res.reassignedCount} طلبات ركاب تلقائياً للسائق التالي.`
        );
      } else {
        setActionNotice('تم انسحابك من الطابور بنجاح.');
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر الانسحاب من الدور.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Passenger Handlers
  async function handleCreateRequest(payload: {
    stationId: StationId;
    requestedTime: string;
    seats: number;
  }) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await createPassengerRequest(token, payload);
      setPassengerWorkspace(res.workspace);
      if (res.workspace.activeRequest?.status === 'matched') {
        setActionNotice('تم ربط حجزك بنجاح مع أول سائق متاح في الدور.');
      } else {
        setActionNotice('تم وضع طلبك في قائمة الانتظار وسيتم ربطك بأول سائق ينضم.');
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تسجيل الطلب.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancelRequest(requestId: string) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await cancelPassengerRequest(token, requestId);
      setPassengerWorkspace(res.workspace);
      setActionNotice('تم إلغاء الحجز وعاد المقعد متاحاً في التكسي.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر إلغاء الحجز.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSwitchStation(requestId: string, stationId: StationId) {
    if (!token) return;
    setActionLoading(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await switchPassengerStation(token, requestId, stationId);
      setPassengerWorkspace(res.workspace);
      setActionNotice('تم نقل طلبك إلى الموقف البديل بنجاح.');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'تعذر تبديل الموقف.'
      );
    } finally {
      setActionLoading(false);
    }
  }

  const stats = board?.stats ?? {
    activeDrivers: 0,
    readyTaxis: 0,
    matchedPassengers: 0,
    waitingPassengers: 0,
    completedTrips: 0,
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <Header user={user} onActionClick={handleHeaderAction} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section id="workspace-section" className="scroll-mt-20">
          {!user ? (
            <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 lg:col-span-7">
                {!imgError ? (
                  <img
                    src="/src/assets/images/sabboura_damascus_corridor_1796651728670.jpg"
                    alt="طريق الصبورة دمشق وتكسي ينتظر في الموقف"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-72 w-full object-cover lg:h-full"
                  />
                ) : (
                  <div className="h-72 w-full bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-900 lg:h-full" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/15" />
                <div className="relative flex h-full flex-col justify-end p-6 sm:p-10 lg:absolute lg:inset-0">
                  <div className="max-w-xl">
                    <p className="text-xs font-medium text-emerald-300">
                      منطقة الصبورة · ريف دمشق · تحت جسر الحرية
                    </p>
                    <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                      دورك — الصبورة: اصطفاف عادل وتجميع ذكي دون دوران في الشوارع
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                      وداعاً لهدر البنزين وساعات الانتظار الطويلة. يسجّل السائق دوره بالأسبقية في موقف الصناعة أو دوار الزيتونة أو تحت جسر الحرية، ويحجز الراكب موعد خروجه ليرتبط تلقائياً بأول تكسي متاح.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <AuthPanel
                  onLogin={handleLogin}
                  isLoading={authLoading}
                  error={authError}
                />
              </div>
            </div>
          ) : user.role === 'passenger' && passengerWorkspace ? (
            <PassengerWorkspace
              user={user}
              workspace={passengerWorkspace}
              board={board}
              onCreateRequest={handleCreateRequest}
              onCancelRequest={handleCancelRequest}
              onSwitchStation={handleSwitchStation}
              isSubmitting={actionLoading}
              error={actionError}
              notice={actionNotice}
            />
          ) : user.role === 'driver' && driverWorkspace ? (
            <DriverWorkspace
              user={user}
              workspace={driverWorkspace}
              board={board}
              onJoinQueue={handleJoinQueue}
              onDepart={handleDepart}
              onComplete={handleCompleteTrip}
              onWithdraw={handleWithdraw}
              isSubmitting={actionLoading}
              error={actionError}
              notice={actionNotice}
            />
          ) : (
            <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-8" />
          )}
        </section>

        {/* Full-width 4-column live KPI strip below hero/workspace */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white">
          <div className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-x-reverse sm:divide-y-0">
            <div className="p-5 sm:px-6">
              <p className="text-xs text-slate-500">تكاسي في الطابور حالياً</p>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {stats.activeDrivers}
              </p>
            </div>
            <div className="p-5 sm:px-6">
              <p className="text-xs text-slate-500">جاهزة للانطلاق (4/4)</p>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-700">
                {stats.readyTaxis}
              </p>
            </div>
            <div className="p-5 sm:px-6">
              <p className="text-xs text-slate-500">مقاعد ركاب مرتبطة</p>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {stats.matchedPassengers}
              </p>
            </div>
            <div className="p-5 sm:px-6">
              <p className="text-xs text-slate-500">رحلات منطلقة ومنجزة</p>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {stats.completedTrips}
              </p>
            </div>
          </div>
        </section>

        <StationBoard
          board={board}
          onResetScenario={handleResetScenario}
          isResetting={isResetting}
        />

        <RouteCorridorSection />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <p>دورك — الصبورة · تنظيم طوابير النقل بين الصبورة ودمشق</p>
          <p>موقف الصناعة · دوار الزيتونة · تحت جسر الحرية</p>
        </div>
      </footer>
    </div>
  );
}
