import React, { useState } from 'react';
import { Car, UserCheck, ArrowLeft } from 'lucide-react';
import type { UserRole } from '../shared/types';

interface AuthPanelProps {
  onLogin: (payload: {
    name: string;
    phone: string;
    role: UserRole;
    carPlate?: string;
  }) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const SCENARIO_PRESETS: Array<{
  label: string;
  name: string;
  phone: string;
  role: UserRole;
  carPlate?: string;
}> = [
  {
    label: 'أبو أحمد (سائق)',
    name: 'أبو أحمد',
    phone: '0933112201',
    role: 'driver',
    carPlate: 'دمشق 482193 · هونداي إلانترا',
  },
  {
    label: 'سامر (سائق)',
    name: 'سامر',
    phone: '0944223302',
    role: 'driver',
    carPlate: 'دمشق 619405 · كيا سيراتو',
  },
  {
    label: 'ماهر (سائق)',
    name: 'ماهر',
    phone: '0955334403',
    role: 'driver',
    carPlate: 'ريف دمشق 703118 · كيا ريو',
  },
  {
    label: 'سارة (راكبة)',
    name: 'سارة',
    phone: '0988102030',
    role: 'passenger',
  },
  {
    label: 'كريم (راكب)',
    name: 'كريم',
    phone: '0991203040',
    role: 'passenger',
  },
  {
    label: 'نور (راكبة)',
    name: 'نور',
    phone: '0932304050',
    role: 'passenger',
  },
];

export function AuthPanel({ onLogin, isLoading, error }: AuthPanelProps) {
  const [role, setRole] = useState<UserRole>('passenger');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [carPlate, setCarPlate] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onLogin({
      name,
      phone,
      role,
      carPlate: role === 'driver' ? carPlate : undefined,
    });
  }

  async function handleQuickLogin(preset: (typeof SCENARIO_PRESETS)[number]) {
    setRole(preset.role);
    setName(preset.name);
    setPhone(preset.phone);
    setCarPlate(preset.carPlate ?? '');
    await onLogin({
      name: preset.name,
      phone: preset.phone,
      role: preset.role,
      carPlate: preset.carPlate,
    });
  }

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          دخول سريع إلى المنصة
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          اختر صفتك وأدخل بياناتك لحجز مقعدك أو تسجيل حضورك في طابور الموقف.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setRole('passenger')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              role === 'passenger'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>راكب</span>
          </button>
          <button
            type="button"
            onClick={() => setRole('driver')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              role === 'driver'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Car className="h-4 w-4 shrink-0" />
            <span>سائق تكسي</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="auth-name"
              className="block text-sm font-medium text-slate-700"
            >
              الاسم
            </label>
            <input
              id="auth-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={role === 'driver' ? 'مثال: أبو أحمد' : 'مثال: سارة'}
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="auth-phone"
              className="block text-sm font-medium text-slate-700"
            >
              رقم الموبايل
            </label>
            <input
              id="auth-phone"
              type="tel"
              required
              dir="ltr"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09XXXXXXXX"
              className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left font-mono text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          {role === 'driver' && (
            <div>
              <label
                htmlFor="auth-car"
                className="block text-sm font-medium text-slate-700"
              >
                رقم السيارة والطراز
              </label>
              <input
                id="auth-car"
                type="text"
                required
                value={carPlate}
                onChange={(e) => setCarPlate(e.target.value)}
                placeholder="مثال: دمشق 482193 · هونداي إلانترا"
                className="mt-1.5 block w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <span>{isLoading ? 'جارٍ التحقق...' : 'دخول إلى الحساب'}</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </form>
      </div>

      <div className="mt-6 border-t border-slate-100 pt-5">
        <p className="text-xs font-medium text-slate-500">
          دخول مباشر لتجربة سيناريو الصبورة (يمكنك أيضاً فتح نافذة ثانية لاختبار التزامن الحي):
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.phone + preset.role}
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickLogin(preset)}
              className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-600 hover:bg-emerald-50 hover:text-emerald-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
