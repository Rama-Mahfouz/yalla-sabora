import type { User } from '../shared/types';

interface HeaderProps {
  user: User | null;
  onActionClick: () => void;
}

export function Header({ user, onActionClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          دورك الصبورة
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#stations-board"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            لوحة المواقف
          </a>
          <a
            href="#workspace-section"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {user ? (user.role === 'driver' ? 'لوحة السائق' : 'واجهة الراكب') : 'تسجيل الدخول'}
          </a>
          <a
            href="#route-corridor"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            مسار الخط
          </a>
          <a
            href="#how-it-works"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            آلية العمل
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onActionClick}
            className="min-h-[40px] rounded-lg bg-emerald-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? `تبديل الحساب · ${user.name}` : 'تسجيل الدخول'}
          </button>
        </div>
      </div>
    </header>
  );
}
