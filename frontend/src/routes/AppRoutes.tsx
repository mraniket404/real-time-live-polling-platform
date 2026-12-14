import {
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import {
  ProtectedRoute,
} from './ProtectedRoute';

import {
  PublicRoute,
} from './PublicRoute';

import {
  LoginPage,
} from '../pages/auth/LoginPage';

import {
  RegisterPage,
} from '../pages/auth/RegisterPage';

import {
  HostDashboardPage,
} from '../pages/host/HostDashboardPage';

import {
  CreateSessionPage,
} from '../pages/host/CreateSessionPage';

import {
  SessionStudioPage,
} from '../pages/host/SessionStudioPage';

import {
  EditSessionPage,
} from '../pages/host/EditSessionPage';

import {
  ParticipantDashboardPage,
} from '../pages/participant/ParticipantDashboardPage';

import {
  ParticipantArenaPage,
} from '../pages/participant/ParticipantArenaPage';

import {
  AdminDashboardPage,
} from '../pages/admin/AdminDashboardPage';

import {
  UnauthorizedPage,
} from '../pages/errors/UnauthorizedPage';

import {
  NotFoundPage,
} from '../pages/errors/NotFoundPage';

import {
  useAuth,
} from '../hooks/use-auth';

import {
  PageLoader,
} from '../components/common/PageLoader';

import {
  getRoleHomePath,
} from '../utils/auth-navigation';

function HomeRedirect() {
  const {
    user,
    isAuthenticated,
    isLoading,
  } = useAuth();

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <Navigate
      to={
        isAuthenticated && user
          ? getRoleHomePath(user.role)
          : '/login'
      }
      replace
    />
  );
}

export function AppRoutes() {
  return (
    <Routes>

      <Route
        path="/"
        element={<HomeRedirect />}
      />

      {/* Public routes */}

      <Route element={<PublicRoute />}>

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route
          path="/register"
          element={<RegisterPage />}
        />

      </Route>

      {/* Host routes */}

      <Route
        element={
          <ProtectedRoute
            allowedRoles={['HOST']}
          />
        }
      >

        <Route
          path="/host"
          element={
            <Navigate
              to="/host/dashboard"
              replace
            />
          }
        />

        <Route
          path="/host/dashboard"
          element={<HostDashboardPage />}
        />

        <Route
          path="/host/sessions/new"
          element={<CreateSessionPage />}
        />

        <Route
          path="/host/sessions/:sessionId"
          element={<SessionStudioPage />}
        />

        <Route
          path="/host/sessions/:sessionId/edit"
          element={<EditSessionPage />}
        />

      </Route>

      {/* Participant routes */}

      <Route
        element={
          <ProtectedRoute
            allowedRoles={['PARTICIPANT']}
          />
        }
      >

        <Route
          path="/participant"
          element={
            <Navigate
              to="/participant/dashboard"
              replace
            />
          }
        />

        <Route
          path="/participant/dashboard"
          element={
            <ParticipantDashboardPage />
          }
        />

        <Route
          path="/participant/sessions/:sessionId"
          element={
            <ParticipantArenaPage />
          }
        />

      </Route>

      {/* Admin routes */}

      <Route
        element={
          <ProtectedRoute
            allowedRoles={['ADMIN']}
          />
        }
      >

        <Route
          path="/admin"
          element={<AdminDashboardPage />}
        />

      </Route>

      {/* Error routes */}

      <Route
        path="/unauthorized"
        element={<UnauthorizedPage />}
      />

      <Route
        path="*"
        element={<NotFoundPage />}
      />

    </Routes>
  );
}