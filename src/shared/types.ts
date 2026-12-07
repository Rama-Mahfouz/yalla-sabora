export type UserRole = 'driver' | 'passenger';

export type Direction = 'outbound' | 'return';

export type StationId = 'sinaa' | 'zaytouna' | 'hurriya';

export interface StationMeta {
  id: StationId;
  name: string;
  area: string;
  direction: Direction;
  directionLabel: string;
  openTime: string;
  closeTime: string;
  hoursLabel: string;
  queueRule: string;
  siblingStationId?: StationId;
}

export const STATIONS: Record<StationId, StationMeta> = {
  sinaa: {
    id: 'sinaa',
    name: 'موقف الصناعة',
    area: 'الصبورة',
    direction: 'outbound',
    directionLabel: 'ذهاب: الصبورة ➔ دمشق',
    openTime: '08:00',
    closeTime: '20:30',
    hoursLabel: '8:00 صباحاً – 8:30 مساءً',
    queueRule: 'طابور مستقل حسب أسبقية تسجيل السائق',
    siblingStationId: 'zaytouna',
  },
  zaytouna: {
    id: 'zaytouna',
    name: 'دوار الزيتونة',
    area: 'الصبورة',
    direction: 'outbound',
    directionLabel: 'ذهاب: الصبورة ➔ دمشق',
    openTime: '08:00',
    closeTime: '20:30',
    hoursLabel: '8:00 صباحاً – 8:30 مساءً',
    queueRule: 'طابور مستقل حسب أسبقية تسجيل السائق',
    siblingStationId: 'sinaa',
  },
  hurriya: {
    id: 'hurriya',
    name: 'تحت جسر الحرية',
    area: 'دمشق',
    direction: 'return',
    directionLabel: 'عودة: دمشق ➔ الصبورة',
    openTime: '09:00',
    closeTime: '22:00',
    hoursLabel: '9:00 صباحاً – 10:00 مساءً',
    queueRule: 'طابور موحد للعودة حسب أسبقية وصول السائق',
  },
};

export const STATION_LIST: StationMeta[] = [
  STATIONS.sinaa,
  STATIONS.zaytouna,
  STATIONS.hurriya,
];

export type DriverQueueStatus =
  | 'waiting'
  | 'filling'
  | 'ready'
  | 'departed'
  | 'completed'
  | 'withdrawn';

export type PassengerRequestStatus =
  | 'matched'
  | 'waiting_driver'
  | 'departed'
  | 'cancelled'
  | 'completed';

export interface User {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  carPlate?: string;
  createdAt: number;
}

export interface DriverQueueEntry {
  id: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  carPlate: string;
  stationId: StationId;
  direction: Direction;
  joinedAt: number;
  capacity: 4;
  bookedSeats: number;
  targetTime: string | null;
  status: DriverQueueStatus;
  departedAt?: number;
  completedAt?: number;
}

export interface PassengerRequest {
  id: string;
  passengerId: string;
  passengerName: string;
  passengerPhone: string;
  stationId: StationId;
  direction: Direction;
  requestedTime: string;
  seats: number;
  queueEntryId: string | null;
  status: PassengerRequestStatus;
  createdAt: number;
  reassignedFromDriver?: string;
}

export interface PublicQueueItem {
  id: string;
  driverName: string;
  carPlate: string;
  stationId: StationId;
  direction: Direction;
  joinedAt: number;
  capacity: 4;
  bookedSeats: number;
  targetTime: string | null;
  status: DriverQueueStatus;
  rank: number | null; // 1-based position among waiting/filling intake queue
  passengerSummary: Array<{ firstName: string; seats: number; requestedTime: string }>;
}

export interface PublicStationSnapshot {
  station: StationMeta;
  intakeQueue: PublicQueueItem[];
  readyToDepart: PublicQueueItem[];
  recentlyDepartedCount: number;
  waitingPassengersCount: number;
}

export interface PublicBoardState {
  stations: Record<StationId, PublicStationSnapshot>;
  stats: {
    activeDrivers: number;
    readyTaxis: number;
    matchedPassengers: number;
    waitingPassengers: number;
    completedTrips: number;
  };
  updatedAt: number;
}

export interface BalanceSuggestion {
  hasAlternative: boolean;
  alternativeStationId?: StationId;
  alternativeStationName?: string;
  availableDriversCount?: number;
  firstDriverName?: string;
  firstDriverRank?: number;
  firstDriverSeats?: number;
  firstDriverTargetTime?: string | null;
}

export interface DriverWorkspaceData {
  activeEntry: DriverQueueEntry | null;
  queueRank: number | null;
  passengers: PassengerRequest[];
  recentTrips: DriverQueueEntry[];
}

export interface PassengerWorkspaceData {
  activeRequest: PassengerRequest | null;
  assignedDriver: {
    id: string;
    driverName: string;
    driverPhone: string;
    carPlate: string;
    bookedSeats: number;
    capacity: 4;
    targetTime: string | null;
    status: DriverQueueStatus;
    queueRank: number | null;
    coPassengersCount: number;
  } | null;
  balanceSuggestion: BalanceSuggestion;
  recentRequests: PassengerRequest[];
}

export interface AuthSessionResponse {
  token: string;
  user: User;
}
