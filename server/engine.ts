import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { STATIONS } from '../src/shared/types.ts';
import type {
  BalanceSuggestion,
  Direction,
  DriverQueueEntry,
  DriverWorkspaceData,
  PassengerRequest,
  PassengerWorkspaceData,
  PublicBoardState,
  PublicQueueItem,
  PublicStationSnapshot,
  StationId,
  User,
  UserRole,
} from '../src/shared/types.ts';

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: number;
}

interface DatabaseSchema {
  users: User[];
  queue: DriverQueueEntry[];
  requests: PassengerRequest[];
  sessions: SessionRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'dorak-db.json');

export function parseMinutes(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function isWithinOperatingHours(stationId: StationId, hhmm: string): boolean {
  const station = STATIONS[stationId];
  const mins = parseMinutes(hhmm);
  const open = parseMinutes(station.openTime);
  const close = parseMinutes(station.closeTime);
  if (mins === null || open === null || close === null) return false;
  return mins >= open && mins <= close;
}

function createSeedDatabase(): DatabaseSchema {
  const baseTime = Date.now() - 1000 * 60 * 30;
  const users: User[] = [
    {
      id: 'drv-abu-ahmad',
      name: 'أبو أحمد',
      phone: '0933112201',
      role: 'driver',
      carPlate: 'دمشق 482193 · هونداي إلانترا',
      createdAt: baseTime,
    },
    {
      id: 'drv-samer',
      name: 'سامر',
      phone: '0944223302',
      role: 'driver',
      carPlate: 'دمشق 619405 · كيا سيراتو',
      createdAt: baseTime + 1000,
    },
    {
      id: 'drv-maher',
      name: 'ماهر',
      phone: '0955334403',
      role: 'driver',
      carPlate: 'ريف دمشق 703118 · كيا ريو',
      createdAt: baseTime + 2000,
    },
    {
      id: 'drv-khaldoun',
      name: 'خلدون',
      phone: '0966445504',
      role: 'driver',
      carPlate: 'دمشق 318920 · شيري أريزو',
      createdAt: baseTime + 3000,
    },
    {
      id: 'psg-sara',
      name: 'سارة',
      phone: '0988102030',
      role: 'passenger',
      createdAt: baseTime + 4000,
    },
    {
      id: 'psg-karim',
      name: 'كريم',
      phone: '0991203040',
      role: 'passenger',
      createdAt: baseTime + 5000,
    },
    {
      id: 'psg-noor',
      name: 'نور',
      phone: '0932304050',
      role: 'passenger',
      createdAt: baseTime + 6000,
    },
  ];

  const queue: DriverQueueEntry[] = [
    {
      id: 'q-seed-1',
      driverId: 'drv-abu-ahmad',
      driverName: 'أبو أحمد',
      driverPhone: '0933112201',
      carPlate: 'دمشق 482193 · هونداي إلانترا',
      stationId: 'sinaa',
      direction: 'outbound',
      joinedAt: baseTime + 60_000,
      capacity: 4,
      bookedSeats: 0,
      targetTime: null,
      status: 'waiting',
    },
    {
      id: 'q-seed-2',
      driverId: 'drv-samer',
      driverName: 'سامر',
      driverPhone: '0944223302',
      carPlate: 'دمشق 619405 · كيا سيراتو',
      stationId: 'sinaa',
      direction: 'outbound',
      joinedAt: baseTime + 120_000,
      capacity: 4,
      bookedSeats: 0,
      targetTime: null,
      status: 'waiting',
    },
    {
      id: 'q-seed-3',
      driverId: 'drv-maher',
      driverName: 'ماهر',
      driverPhone: '0955334403',
      carPlate: 'ريف دمشق 703118 · كيا ريو',
      stationId: 'zaytouna',
      direction: 'outbound',
      joinedAt: baseTime + 90_000,
      capacity: 4,
      bookedSeats: 0,
      targetTime: null,
      status: 'waiting',
    },
    {
      id: 'q-seed-4',
      driverId: 'drv-khaldoun',
      driverName: 'خلدون',
      driverPhone: '0966445504',
      carPlate: 'دمشق 318920 · شيري أريزو',
      stationId: 'hurriya',
      direction: 'return',
      joinedAt: baseTime + 150_000,
      capacity: 4,
      bookedSeats: 0,
      targetTime: null,
      status: 'waiting',
    },
  ];

  return {
    users,
    queue,
    requests: [],
    sessions: [],
  };
}

export class DorakEngine {
  private db: DatabaseSchema;

  constructor() {
    this.db = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        if (
          Array.isArray(parsed.users) &&
          Array.isArray(parsed.queue) &&
          Array.isArray(parsed.requests)
        ) {
          return {
            users: parsed.users,
            queue: parsed.queue,
            requests: parsed.requests,
            sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          };
        }
      }
    } catch {
      // Fallback to fresh seed if file corrupted
    }
    const seed = createSeedDatabase();
    this.db = seed;
    this.save();
    return seed;
  }

  private save(): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpFile = `${DB_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.db, null, 2), 'utf-8');
      fs.renameSync(tmpFile, DB_FILE);
    } catch (err) {
      console.error('Failed to persist Dorak database:', err);
    }
  }

  resetScenario(preserveSessions = true): PublicBoardState {
    const seed = createSeedDatabase();
    const existingSessions = preserveSessions ? this.db.sessions : [];
    const existingCustomUsers = preserveSessions
      ? this.db.users.filter((u) => !seed.users.some((su) => su.id === u.id))
      : [];
    this.db = {
      users: [...seed.users, ...existingCustomUsers],
      queue: seed.queue,
      requests: [],
      sessions: existingSessions,
    };
    this.save();
    return this.getPublicBoardState();
  }

  // --- Auth ---

  loginOrRegister(input: {
    name: string;
    phone: string;
    role: UserRole;
    carPlate?: string;
  }): { token: string; user: User } {
    const name = input.name.trim();
    const phone = input.phone.replace(/\s+/g, '').trim();
    const role = input.role;
    const carPlate = (input.carPlate ?? '').trim();

    if (name.length < 2 || name.length > 50) {
      throw new Error('يرجى إدخال اسم صحيح (حرفان على الأقل).');
    }
    if (!/^[0-9+]{7,15}$/.test(phone)) {
      throw new Error('يرجى إدخال رقم موبايل صحيح (7 إلى 15 رقماً).');
    }
    if (role !== 'driver' && role !== 'passenger') {
      throw new Error('يرجى اختيار الصفة: سائق أو راكب.');
    }
    if (role === 'driver' && carPlate.length < 3) {
      throw new Error('يرجى إدخال رقم السيارة أو نوعها للسائق.');
    }

    let user = this.db.users.find((u) => u.phone === phone && u.role === role);
    if (!user) {
      // Also check if same phone had other role; allow distinct role profile or create new id
      user = {
        id: `${role === 'driver' ? 'drv' : 'psg'}-${crypto.randomUUID().slice(0, 8)}`,
        name,
        phone,
        role,
        carPlate: role === 'driver' ? carPlate : undefined,
        createdAt: Date.now(),
      };
      this.db.users.push(user);
    } else {
      user.name = name;
      if (role === 'driver' && carPlate) {
        user.carPlate = carPlate;
      }
    }

    const token = crypto.randomBytes(32).toString('hex');
    this.db.sessions.push({
      token,
      userId: user.id,
      createdAt: Date.now(),
    });
    // Keep session table bounded
    if (this.db.sessions.length > 200) {
      this.db.sessions = this.db.sessions.slice(-200);
    }
    this.save();
    return { token, user };
  }

  getUserByToken(token: string | undefined): User | null {
    if (!token) return null;
    const session = this.db.sessions.find((s) => s.token === token);
    if (!session) return null;
    return this.db.users.find((u) => u.id === session.userId) ?? null;
  }

  logout(token: string | undefined): void {
    if (!token) return;
    this.db.sessions = this.db.sessions.filter((s) => s.token !== token);
    this.save();
  }

  // --- Helpers ---

  private getIntakeQueue(stationId: StationId): DriverQueueEntry[] {
    return this.db.queue
      .filter(
        (q) =>
          q.stationId === stationId &&
          (q.status === 'waiting' || q.status === 'filling')
      )
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }

  private isTimeCompatible(
    taxi: DriverQueueEntry,
    requestedTime: string
  ): boolean {
    if (taxi.status === 'waiting' || !taxi.targetTime) return true;
    const t1 = parseMinutes(taxi.targetTime);
    const t2 = parseMinutes(requestedTime);
    if (t1 === null || t2 === null) return false;
    return Math.abs(t1 - t2) <= 15;
  }

  private findCompatibleTaxi(
    stationId: StationId,
    requestedTime: string,
    seats: number
  ): DriverQueueEntry | null {
    const candidates = this.getIntakeQueue(stationId);
    for (const taxi of candidates) {
      if (
        taxi.bookedSeats + seats <= taxi.capacity &&
        this.isTimeCompatible(taxi, requestedTime)
      ) {
        return taxi;
      }
    }
    return null;
  }

  private bindRequestToTaxi(req: PassengerRequest, taxi: DriverQueueEntry): void {
    req.queueEntryId = taxi.id;
    req.status = 'matched';
    if (taxi.status === 'waiting' || !taxi.targetTime) {
      taxi.targetTime = req.requestedTime;
      taxi.status = 'filling';
    }
    taxi.bookedSeats += req.seats;
    if (taxi.bookedSeats >= taxi.capacity) {
      taxi.status = 'ready';
    }
  }

  private sweepWaitingPassengers(stationId: StationId): void {
    const waiting = this.db.requests
      .filter((r) => r.stationId === stationId && r.status === 'waiting_driver')
      .sort((a, b) => a.createdAt - b.createdAt);

    for (const req of waiting) {
      const taxi = this.findCompatibleTaxi(
        stationId,
        req.requestedTime,
        req.seats
      );
      if (taxi) {
        this.bindRequestToTaxi(req, taxi);
      }
    }
  }

  // --- Driver Actions ---

  joinDriverQueue(driver: User, stationId: StationId): DriverQueueEntry {
    if (driver.role !== 'driver') {
      throw new Error('هذه العملية متاحة للسائقين فقط.');
    }
    if (!STATIONS[stationId]) {
      throw new Error('الموقف المختار غير صالح.');
    }

    const existingActive = this.db.queue.find(
      (q) =>
        q.driverId === driver.id &&
        (q.status === 'waiting' ||
          q.status === 'filling' ||
          q.status === 'ready' ||
          q.status === 'departed')
    );
    if (existingActive) {
      throw new Error(
        `أنت مسجل حالياً في ${STATIONS[existingActive.stationId].name}. يرجى إنهاء الرحلة أو الانسحاب أولاً.`
      );
    }

    const station = STATIONS[stationId];
    const entry: DriverQueueEntry = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      driverId: driver.id,
      driverName: driver.name,
      driverPhone: driver.phone,
      carPlate: driver.carPlate || 'سيارة تكسي',
      stationId,
      direction: station.direction,
      joinedAt: Date.now(),
      capacity: 4,
      bookedSeats: 0,
      targetTime: null,
      status: 'waiting',
    };

    this.db.queue.push(entry);
    this.sweepWaitingPassengers(stationId);
    this.save();
    return entry;
  }

  departTaxi(driver: User, queueEntryId: string): DriverQueueEntry {
    const entry = this.db.queue.find((q) => q.id === queueEntryId);
    if (!entry) throw new Error('سجل الدور غير موجود.');
    if (entry.driverId !== driver.id) {
      throw new Error('غير مصرح لك بتعديل هذا الدور.');
    }
    if (entry.status !== 'ready' && entry.status !== 'filling') {
      throw new Error('لا يمكن الانطلاق حالياً.');
    }
    if (entry.bookedSeats < 1) {
      throw new Error('لا يوجد ركاب محجوزون للانطلاق بعد.');
    }

    entry.status = 'departed';
    entry.departedAt = Date.now();
    for (const req of this.db.requests) {
      if (req.queueEntryId === entry.id && req.status === 'matched') {
        req.status = 'departed';
      }
    }
    this.save();
    return entry;
  }

  completeTrip(driver: User, queueEntryId: string): DriverQueueEntry {
    const entry = this.db.queue.find((q) => q.id === queueEntryId);
    if (!entry) throw new Error('سجل الدور غير موجود.');
    if (entry.driverId !== driver.id) {
      throw new Error('غير مصرح لك بتعديل هذه الرحلة.');
    }
    if (entry.status !== 'departed') {
      throw new Error('الرحلة لم تنطلق بعد.');
    }

    entry.status = 'completed';
    entry.completedAt = Date.now();
    for (const req of this.db.requests) {
      if (req.queueEntryId === entry.id && req.status === 'departed') {
        req.status = 'completed';
      }
    }
    this.save();
    return entry;
  }

  withdrawDriver(driver: User, queueEntryId: string): {
    withdrawnEntry: DriverQueueEntry;
    reassignedCount: number;
    waitingCount: number;
  } {
    const entry = this.db.queue.find((q) => q.id === queueEntryId);
    if (!entry) throw new Error('سجل الدور غير موجود.');
    if (entry.driverId !== driver.id) {
      throw new Error('غير مصرح لك بالانسحاب من هذا الدور.');
    }
    if (
      entry.status !== 'waiting' &&
      entry.status !== 'filling' &&
      entry.status !== 'ready'
    ) {
      throw new Error('لا يمكن الانسحاب بعد انطلاق الرحلة.');
    }

    const displacedPassengers = this.db.requests
      .filter((r) => r.queueEntryId === entry.id && r.status === 'matched')
      .sort((a, b) => a.createdAt - b.createdAt);

    entry.status = 'withdrawn';
    entry.bookedSeats = 0;

    let reassignedCount = 0;
    let waitingCount = 0;

    for (const req of displacedPassengers) {
      req.queueEntryId = null;
      req.reassignedFromDriver = entry.driverName;

      const nextTaxi = this.findCompatibleTaxi(
        entry.stationId,
        req.requestedTime,
        req.seats
      );
      if (nextTaxi) {
        this.bindRequestToTaxi(req, nextTaxi);
        reassignedCount += 1;
      } else {
        req.status = 'waiting_driver';
        waitingCount += 1;
      }
    }

    this.save();
    return { withdrawnEntry: entry, reassignedCount, waitingCount };
  }

  // --- Passenger Actions ---

  getBalanceSuggestion(
    stationId: StationId,
    requestedTime: string,
    seats: number
  ): BalanceSuggestion {
    const directTaxi = this.findCompatibleTaxi(stationId, requestedTime, seats);
    if (directTaxi) {
      return { hasAlternative: false };
    }

    const station = STATIONS[stationId];
    if (!station.siblingStationId) {
      return { hasAlternative: false };
    }

    const siblingId = station.siblingStationId;
    const siblingQueue = this.getIntakeQueue(siblingId);
    const matchingSibling = this.findCompatibleTaxi(
      siblingId,
      requestedTime,
      seats
    );

    if (!matchingSibling) {
      return { hasAlternative: false };
    }

    const rank = siblingQueue.findIndex((q) => q.id === matchingSibling.id) + 1;

    return {
      hasAlternative: true,
      alternativeStationId: siblingId,
      alternativeStationName: STATIONS[siblingId].name,
      availableDriversCount: siblingQueue.length,
      firstDriverName: matchingSibling.driverName,
      firstDriverRank: rank > 0 ? rank : 1,
      firstDriverSeats: matchingSibling.bookedSeats,
      firstDriverTargetTime: matchingSibling.targetTime,
    };
  }

  createPassengerRequest(
    passenger: User,
    input: {
      stationId: StationId;
      requestedTime: string;
      seats: number;
    }
  ): {
    request: PassengerRequest;
    balanceSuggestion: BalanceSuggestion;
  } {
    if (passenger.role !== 'passenger') {
      throw new Error('هذه العملية متاحة للركاب فقط.');
    }
    const station = STATIONS[input.stationId];
    if (!station) {
      throw new Error('الموقف المختار غير صالح.');
    }
    const seats = Number(input.seats);
    if (!Number.isInteger(seats) || seats < 1 || seats > 4) {
      throw new Error('عدد المقاعد يجب أن يكون بين 1 و 4.');
    }
    if (!isWithinOperatingHours(input.stationId, input.requestedTime)) {
      throw new Error(
        `التوقيت المختار خارج ساعات عمل ${station.name} (${station.hoursLabel}).`
      );
    }

    const existingActive = this.db.requests.find(
      (r) =>
        r.passengerId === passenger.id &&
        (r.status === 'matched' ||
          r.status === 'waiting_driver' ||
          r.status === 'departed')
    );
    if (existingActive) {
      throw new Error(
        'لديك حجز فعال حالياً. يمكنك إلغاء الحجز الحالي أولاً لإنشاء طلب جديد.'
      );
    }

    const req: PassengerRequest = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      passengerId: passenger.id,
      passengerName: passenger.name,
      passengerPhone: passenger.phone,
      stationId: input.stationId,
      direction: station.direction,
      requestedTime: input.requestedTime,
      seats,
      queueEntryId: null,
      status: 'waiting_driver',
      createdAt: Date.now(),
    };

    const compatibleTaxi = this.findCompatibleTaxi(
      input.stationId,
      input.requestedTime,
      seats
    );

    if (compatibleTaxi) {
      this.bindRequestToTaxi(req, compatibleTaxi);
    }

    this.db.requests.push(req);
    this.save();

    const balanceSuggestion =
      req.status === 'waiting_driver'
        ? this.getBalanceSuggestion(input.stationId, input.requestedTime, seats)
        : { hasAlternative: false };

    return { request: req, balanceSuggestion };
  }

  cancelPassengerRequest(passenger: User, requestId: string): PassengerRequest {
    const req = this.db.requests.find((r) => r.id === requestId);
    if (!req) throw new Error('الطلب غير موجود.');
    if (req.passengerId !== passenger.id) {
      throw new Error('غير مصرح لك بإلغاء هذا الطلب.');
    }
    if (req.status !== 'matched' && req.status !== 'waiting_driver') {
      throw new Error('لا يمكن إلغاء الطلب بعد انطلاق الرحلة.');
    }

    const linkedQueueId = req.queueEntryId;
    req.status = 'cancelled';
    req.queueEntryId = null;

    if (linkedQueueId) {
      const taxi = this.db.queue.find((q) => q.id === linkedQueueId);
      if (
        taxi &&
        (taxi.status === 'filling' ||
          taxi.status === 'ready' ||
          taxi.status === 'waiting')
      ) {
        const remaining = this.db.requests.filter(
          (r) => r.queueEntryId === taxi.id && r.status === 'matched'
        );
        taxi.bookedSeats = remaining.reduce((sum, r) => sum + r.seats, 0);
        if (taxi.bookedSeats === 0) {
          taxi.status = 'waiting';
          taxi.targetTime = null;
        } else if (taxi.bookedSeats < taxi.capacity) {
          taxi.status = 'filling';
        }
        this.sweepWaitingPassengers(taxi.stationId);
      }
    }

    this.save();
    return req;
  }

  switchPassengerStation(
    passenger: User,
    requestId: string,
    newStationId: StationId
  ): {
    request: PassengerRequest;
    balanceSuggestion: BalanceSuggestion;
  } {
    const req = this.db.requests.find((r) => r.id === requestId);
    if (!req) throw new Error('الطلب غير موجود.');
    if (req.passengerId !== passenger.id) {
      throw new Error('غير مصرح لك بتعديل هذا الطلب.');
    }
    if (req.status !== 'waiting_driver' && req.status !== 'matched') {
      throw new Error('لا يمكن تبديل الموقف في هذه الحالة.');
    }
    const newStation = STATIONS[newStationId];
    if (!newStation) throw new Error('الموقف غير صالح.');
    if (!isWithinOperatingHours(newStationId, req.requestedTime)) {
      throw new Error(
        `التوقيت المختار خارج ساعات عمل ${newStation.name} (${newStation.hoursLabel}).`
      );
    }

    // Release old seat if any
    if (req.queueEntryId) {
      const oldTaxi = this.db.queue.find((q) => q.id === req.queueEntryId);
      req.queueEntryId = null;
      if (oldTaxi && oldTaxi.status !== 'departed') {
        const remaining = this.db.requests.filter(
          (r) => r.queueEntryId === oldTaxi.id && r.status === 'matched'
        );
        oldTaxi.bookedSeats = remaining.reduce((sum, r) => sum + r.seats, 0);
        if (oldTaxi.bookedSeats === 0) {
          oldTaxi.status = 'waiting';
          oldTaxi.targetTime = null;
        } else if (oldTaxi.bookedSeats < oldTaxi.capacity) {
          oldTaxi.status = 'filling';
        }
      }
    }

    req.stationId = newStationId;
    req.direction = newStation.direction;
    req.status = 'waiting_driver';
    req.reassignedFromDriver = undefined;

    const compatibleTaxi = this.findCompatibleTaxi(
      newStationId,
      req.requestedTime,
      req.seats
    );
    if (compatibleTaxi) {
      this.bindRequestToTaxi(req, compatibleTaxi);
    }

    this.save();

    const balanceSuggestion =
      req.status === 'waiting_driver'
        ? this.getBalanceSuggestion(newStationId, req.requestedTime, req.seats)
        : { hasAlternative: false };

    return { request: req, balanceSuggestion };
  }

  // --- Read Models ---

  private toPublicQueueItem(
    entry: DriverQueueEntry,
    rank: number | null
  ): PublicQueueItem {
    const linked = this.db.requests
      .filter(
        (r) =>
          r.queueEntryId === entry.id &&
          (r.status === 'matched' || r.status === 'departed')
      )
      .sort((a, b) => a.createdAt - b.createdAt);

    return {
      id: entry.id,
      driverName: entry.driverName,
      carPlate: entry.carPlate,
      stationId: entry.stationId,
      direction: entry.direction,
      joinedAt: entry.joinedAt,
      capacity: entry.capacity,
      bookedSeats: entry.bookedSeats,
      targetTime: entry.targetTime,
      status: entry.status,
      rank,
      passengerSummary: linked.map((r) => ({
        firstName: r.passengerName.split(' ')[0] || r.passengerName,
        seats: r.seats,
        requestedTime: r.requestedTime,
      })),
    };
  }

  getPublicBoardState(): PublicBoardState {
    const stationIds: StationId[] = ['sinaa', 'zaytouna', 'hurriya'];
    const stations = {} as Record<StationId, PublicStationSnapshot>;

    let activeDrivers = 0;
    let readyTaxis = 0;
    let matchedPassengers = 0;
    let waitingPassengers = 0;

    for (const sid of stationIds) {
      const intake = this.getIntakeQueue(sid);
      const ready = this.db.queue
        .filter((q) => q.stationId === sid && q.status === 'ready')
        .sort((a, b) => a.joinedAt - b.joinedAt);
      const departedCount = this.db.queue.filter(
        (q) => q.stationId === sid && q.status === 'departed'
      ).length;
      const waitingCount = this.db.requests.filter(
        (r) => r.stationId === sid && r.status === 'waiting_driver'
      ).length;

      activeDrivers += intake.length;
      readyTaxis += ready.length;
      waitingPassengers += waitingCount;

      stations[sid] = {
        station: STATIONS[sid],
        intakeQueue: intake.map((q, idx) => this.toPublicQueueItem(q, idx + 1)),
        readyToDepart: ready.map((q) => this.toPublicQueueItem(q, null)),
        recentlyDepartedCount: departedCount,
        waitingPassengersCount: waitingCount,
      };
    }

    for (const r of this.db.requests) {
      if (r.status === 'matched') {
        matchedPassengers += r.seats;
      }
    }

    const completedTrips = this.db.queue.filter(
      (q) => q.status === 'departed' || q.status === 'completed'
    ).length;

    return {
      stations,
      stats: {
        activeDrivers,
        readyTaxis,
        matchedPassengers,
        waitingPassengers,
        completedTrips,
      },
      updatedAt: Date.now(),
    };
  }

  getDriverWorkspace(driver: User): DriverWorkspaceData {
    const activeEntry =
      this.db.queue.find(
        (q) =>
          q.driverId === driver.id &&
          (q.status === 'waiting' ||
            q.status === 'filling' ||
            q.status === 'ready' ||
            q.status === 'departed')
      ) ?? null;

    let queueRank: number | null = null;
    let passengers: PassengerRequest[] = [];

    if (activeEntry) {
      if (activeEntry.status === 'waiting' || activeEntry.status === 'filling') {
        const intake = this.getIntakeQueue(activeEntry.stationId);
        const idx = intake.findIndex((q) => q.id === activeEntry.id);
        queueRank = idx >= 0 ? idx + 1 : null;
      }
      passengers = this.db.requests
        .filter(
          (r) =>
            r.queueEntryId === activeEntry.id &&
            (r.status === 'matched' || r.status === 'departed')
        )
        .sort((a, b) => a.createdAt - b.createdAt);
    }

    const recentTrips = this.db.queue
      .filter(
        (q) =>
          q.driverId === driver.id &&
          (q.status === 'completed' || q.status === 'withdrawn')
      )
      .sort((a, b) => b.joinedAt - a.joinedAt)
      .slice(0, 6);

    return {
      activeEntry,
      queueRank,
      passengers,
      recentTrips,
    };
  }

  getPassengerWorkspace(passenger: User): PassengerWorkspaceData {
    const activeRequest =
      this.db.requests.find(
        (r) =>
          r.passengerId === passenger.id &&
          (r.status === 'matched' ||
            r.status === 'waiting_driver' ||
            r.status === 'departed')
      ) ?? null;

    let assignedDriver: PassengerWorkspaceData['assignedDriver'] = null;
    let balanceSuggestion: BalanceSuggestion = { hasAlternative: false };

    if (activeRequest) {
      if (activeRequest.queueEntryId) {
        const taxi = this.db.queue.find(
          (q) => q.id === activeRequest.queueEntryId
        );
        if (taxi) {
          const intake = this.getIntakeQueue(taxi.stationId);
          const idx = intake.findIndex((q) => q.id === taxi.id);
          const coPassengersCount = this.db.requests.filter(
            (r) =>
              r.queueEntryId === taxi.id &&
              r.id !== activeRequest.id &&
              (r.status === 'matched' || r.status === 'departed')
          ).length;

          assignedDriver = {
            id: taxi.id,
            driverName: taxi.driverName,
            driverPhone: taxi.driverPhone,
            carPlate: taxi.carPlate,
            bookedSeats: taxi.bookedSeats,
            capacity: taxi.capacity,
            targetTime: taxi.targetTime,
            status: taxi.status,
            queueRank: idx >= 0 ? idx + 1 : null,
            coPassengersCount,
          };
        }
      } else if (activeRequest.status === 'waiting_driver') {
        balanceSuggestion = this.getBalanceSuggestion(
          activeRequest.stationId,
          activeRequest.requestedTime,
          activeRequest.seats
        );
      }
    }

    const recentRequests = this.db.requests
      .filter(
        (r) =>
          r.passengerId === passenger.id &&
          (r.status === 'completed' || r.status === 'cancelled')
      )
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 6);

    return {
      activeRequest,
      assignedDriver,
      balanceSuggestion,
      recentRequests,
    };
  }
}
