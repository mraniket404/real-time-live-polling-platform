import type { ReactNode } from 'react';

import {
  House,
  LogOut,
  UserRound,
} from 'lucide-react';

import {
  Link,
  useNavigate,
} from 'react-router-dom';

import { BrandLogo } from '../common/BrandLogo';

import { useAuth } from '../../hooks/use-auth';

import { getRoleHomePath } from '../../utils/auth-navigation';

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const navigate = useNavigate();

  const { user, logout } = useAuth();

  const homePath = user
    ? getRoleHomePath(user.role)
    : '/login';

  const handleLogout = () => {
    logout();

    navigate('/login', {
      replace: true,
    });
  };

  return (
    <div className="min-h-dvh w-full min-w-0 bg-canvas">

      {/* Desktop navigation */}

      <header className="app-container pt-4 sm:pt-6">

        <nav
          aria-label="Main navigation"
          className="flex min-w-0 items-center justify-between gap-2 rounded-full bg-forest px-4 py-3 shadow-floating sm:px-6"
        >

          <Link
            to={homePath}
            aria-label="LivePoll home"
            className="min-w-0 shrink-0"
          >
            <BrandLogo variant="dark" />
          </Link>

          <div className="hidden items-center gap-3 md:flex">

            <Link
              to={homePath}
              className="flex min-h-11 items-center gap-2 rounded-full bg-pear px-5 text-sm font-bold text-forest"
            >
              <House size={18} />
              Home
            </Link>

          </div>

          <div className="flex min-w-0 items-center gap-2 sm:gap-4">

            <div className="hidden min-w-0 text-right lg:block">

              <p className="max-w-40 truncate text-sm font-bold text-white">
                {user?.name}
              </p>

              <p className="text-xs capitalize text-white/60">
                {user?.role.toLowerCase()}
              </p>

            </div>

            <div className="hidden size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-pear sm:flex">
              <UserRound size={20} />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="hidden min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-bold text-white transition-colors hover:bg-white/20 md:flex"
            >
              <LogOut size={18} />

              <span className="hidden xl:inline">
                Sign out
              </span>
            </button>

          </div>

        </nav>

      </header>

      {/* Page content */}

      <main className="app-container min-w-0 pb-32 pt-7 sm:pt-10 md:pb-12">
        {children}
      </main>

      {/* Mobile navigation */}

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 px-3 md:hidden"
        style={{
          paddingBottom:
            'max(12px, env(safe-area-inset-bottom))',
        }}
      >

        <div className="mx-auto flex w-full max-w-sm items-center justify-around gap-2 rounded-[2rem] bg-forest p-2 shadow-floating">

          <Link
            to={homePath}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-full bg-pear px-2 text-forest"
          >
            <House size={21} />

            <span className="text-[11px] font-bold">
              Home
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-full px-2 text-white hover:bg-white/10"
          >
            <LogOut size={21} />

            <span className="text-[11px] font-bold">
              Sign out
            </span>
          </button>

        </div>

      </nav>

    </div>
  );
}