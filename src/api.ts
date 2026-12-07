import type {
  AuthSessionResponse,
  BalanceSuggestion,
  DriverWorkspaceData,
  PassengerWorkspaceData,
  PublicBoardState,
  StationId,
  User,
  UserRole,
} from './shared/types';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'حدث خطأ أثناء الاتصال بالخادم.');
  }
  return data as T;
}

export function fetchPublicBoard(): Promise<PublicBoardState> {
  return requestJson<PublicBoardState>('/api/state');
}

export function checkAvailability(
  stationId: StationId,
  time: string,
  seats: number
): Promise<BalanceSuggestion> {
  const params = new URLSearchParams({
    stationId,
    time,
    seats: String(seats),
  });
  return requestJson<BalanceSuggestion>(
    `/api/stations/availability?${params.toString()}`
  );
}

export function loginUser(payload: {
  name: string;
  phone: string;
  role: UserRole;
  carPlate?: string;
}): Promise<AuthSessionResponse> {
  return requestJson<AuthSessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutUser(token: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(
    '/api/auth/logout',
    { method: 'POST' },
    token
  );
}

export type WorkspaceResponse =
  | { role: 'driver'; user: User; workspace: DriverWorkspaceData }
  | { role: 'passenger'; user: User; workspace: PassengerWorkspaceData };

export function fetchMyWorkspace(token: string): Promise<WorkspaceResponse> {
  return requestJson<WorkspaceResponse>('/api/me/workspace', {}, token);
}

export function joinDriverQueue(
  token: string,
  stationId: StationId
): Promise<{ workspace: DriverWorkspaceData }> {
  return requestJson<{ workspace: DriverWorkspaceData }>(
    '/api/driver/queue',
    {
      method: 'POST',
      body: JSON.stringify({ stationId }),
    },
    token
  );
}

export function departDriverTaxi(
  token: string,
  queueEntryId: string
): Promise<{ workspace: DriverWorkspaceData }> {
  return requestJson<{ workspace: DriverWorkspaceData }>(
    '/api/driver/depart',
    {
      method: 'POST',
      body: JSON.stringify({ queueEntryId }),
    },
    token
  );
}

export function completeDriverTrip(
  token: string,
  queueEntryId: string
): Promise<{ workspace: DriverWorkspaceData }> {
  return requestJson<{ workspace: DriverWorkspaceData }>(
    '/api/driver/complete',
    {
      method: 'POST',
      body: JSON.stringify({ queueEntryId }),
    },
    token
  );
}

export function withdrawDriverQueue(
  token: string,
  queueEntryId: string
): Promise<{
  reassignedCount: number;
  waitingCount: number;
  workspace: DriverWorkspaceData;
}> {
  return requestJson<{
    reassignedCount: number;
    waitingCount: number;
    workspace: DriverWorkspaceData;
  }>(
    '/api/driver/withdraw',
    {
      method: 'POST',
      body: JSON.stringify({ queueEntryId }),
    },
    token
  );
}

export function createPassengerRequest(
  token: string,
  payload: { stationId: StationId; requestedTime: string; seats: number }
): Promise<{
  balanceSuggestion: BalanceSuggestion;
  workspace: PassengerWorkspaceData;
}> {
  return requestJson<{
    balanceSuggestion: BalanceSuggestion;
    workspace: PassengerWorkspaceData;
  }>(
    '/api/passenger/request',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    token
  );
}

export function cancelPassengerRequest(
  token: string,
  requestId: string
): Promise<{ workspace: PassengerWorkspaceData }> {
  return requestJson<{ workspace: PassengerWorkspaceData }>(
    '/api/passenger/cancel',
    {
      method: 'POST',
      body: JSON.stringify({ requestId }),
    },
    token
  );
}

export function switchPassengerStation(
  token: string,
  requestId: string,
  stationId: StationId
): Promise<{
  balanceSuggestion: BalanceSuggestion;
  workspace: PassengerWorkspaceData;
}> {
  return requestJson<{
    balanceSuggestion: BalanceSuggestion;
    workspace: PassengerWorkspaceData;
  }>(
    '/api/passenger/switch-station',
    {
      method: 'POST',
      body: JSON.stringify({ requestId, stationId }),
    },
    token
  );
}

export function resetMorningScenario(): Promise<{
  ok: boolean;
  board: PublicBoardState;
}> {
  return requestJson<{ ok: boolean; board: PublicBoardState }>(
    '/api/scenario/reset',
    { method: 'POST' }
  );
}
