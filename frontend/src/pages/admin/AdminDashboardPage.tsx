import { ShieldCheck } from 'lucide-react';

import { DashboardLayout } from '../../components/layout/DashboardLayout';

import { useAuth } from '../../hooks/use-auth';

export function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <DashboardLayout>

      <header className="mb-7">

        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">
          Administration
        </p>

        <h1 className="responsive-heading font-bold text-forest">
          Hello, {user?.name.split(' ')[0]}.
        </h1>

      </header>

      <section className="w-full min-w-0 rounded-[2rem] bg-white p-5 sm:p-10">

        <div className="mb-6 flex size-16 items-center justify-center rounded-2xl bg-clay text-forest">
          <ShieldCheck size={32} />
        </div>

        <h2 className="font-display text-2xl font-bold text-forest sm:text-3xl">
          Admin workspace
        </h2>

        <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
          Your administrator account is authenticated.
          Administrative management features are not
          currently available.
        </p>

      </section>

    </DashboardLayout>
  );
}