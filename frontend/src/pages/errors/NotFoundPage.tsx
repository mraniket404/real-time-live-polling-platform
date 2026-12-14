import { ArrowLeft } from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import { BrandLogo } from '../../components/common/BrandLogo';

import { Button } from '../../components/ui/Button';

import { useAuth } from '../../hooks/use-auth';

import { getRoleHomePath } from '../../utils/auth-navigation';

export function NotFoundPage() {
  const navigate = useNavigate();

  const { user } = useAuth();

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-canvas px-3 py-6 sm:p-6">

      <section className="w-full min-w-0 max-w-lg rounded-[2rem] bg-white p-5 text-center sm:p-10">

        <BrandLogo />

        <div
          aria-hidden="true"
          className="my-8 font-display text-[clamp(5rem,18vw,9rem)] font-bold leading-none tracking-tighter text-forest"
        >
          4<span className="text-muted">0</span>4
        </div>

        <h1 className="responsive-heading font-bold text-forest">
          Looks like you're lost.
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-muted">
          The page you're looking for doesn't exist
          or may have been moved.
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
          Back to home
        </Button>

      </section>
    </main>
  );
}