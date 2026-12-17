import {
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { BrandLogo } from '../../components/common/BrandLogo';

import { Button } from '../../components/ui/Button';

import { useAuth } from '../../hooks/use-auth';

import { getRoleHomePath } from '../../utils/auth-navigation';

export function UnauthorizedPage() {
  const navigate = useNavigate();

  const { user } = useAuth();

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-canvas px-3 py-6 sm:p-6">

      <section className="w-full min-w-0 max-w-lg rounded-[2rem] bg-white p-5 text-center sm:p-10">

        <BrandLogo />

        <div className="mx-auto my-8 flex size-20 items-center justify-center rounded-3xl bg-clay text-forest">
          <ShieldAlert size={38} />
        </div>

        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted">
          Access restricted
        </p>

        <h1 className="responsive-heading font-bold text-forest">
          This space isn't available to you.
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-muted">
          Your account doesn't have permission to
          access this page.
        </p>

        <Button
          fullWidth
          className="mt-8"
          leftIcon={<ArrowLeft size={18} />}
          onClick={() =>
            navigate(
              user
                ? getRoleHomePath(user.role)
                : '/login',
              { replace: true },
            )
          }
        >
          {user ? 'Back to dashboard' : 'Sign in'}
        </Button>

      </section>
    </main>
  );
}