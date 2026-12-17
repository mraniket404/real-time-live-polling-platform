import {
  Navigate,
  Outlet,
} from 'react-router-dom';

import { useAuth } from '../hooks/use-auth';

import { PageLoader } from '../components/common/PageLoader';

import { getRoleHomePath } from '../utils/auth-navigation';

export function PublicRoute() {
  const {
    user,
    isAuthenticated,
    isLoading,
  } = useAuth();

  if (isLoading) {
    return <PageLoader />;
  }

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={getRoleHomePath(user.role)}
        replace
      />
    );
  }

  return <Outlet />;
}