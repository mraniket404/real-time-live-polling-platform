import {
  Navigate,
  Outlet,
} from 'react-router-dom';

import { useAuth } from '../hooks/use-auth';

import type { UserRole } from '../types/auth.types';

import { PageLoader } from '../components/common/PageLoader';

import { ErrorState } from '../components/common/ErrorState';

interface ProtectedRouteProps {
  allowedRoles?: readonly UserRole[];
}

export function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const {
    user,
    isAuthenticated,
    isLoading,
    initializationError,
    restoreSession,
    logout,
  } = useAuth();

  if (isLoading) {
    return <PageLoader />;
  }

  if (initializationError) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-canvas p-3 sm:p-6">
        <div className="w-full max-w-md space-y-4">
          <ErrorState
            title="Unable to connect"
            message="We couldn't restore your session. Please check your connection and try again."
            onRetry={() => void restoreSession()}
          />

          <button
            type="button"
            onClick={logout}
            className="min-h-11 w-full text-sm font-bold text-forest"
          >
            Return to sign in
          </button>
        </div>
      </main>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (
    allowedRoles &&
    !allowedRoles.includes(user.role)
  ) {
    return (
      <Navigate
        to="/unauthorized"
        replace
      />
    );
  }

  return <Outlet />;
}