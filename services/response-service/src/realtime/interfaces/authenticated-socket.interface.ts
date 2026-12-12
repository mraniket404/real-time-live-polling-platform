import type { Socket } from 'socket.io';

export type SocketUserRole =
  | 'ADMIN'
  | 'HOST'
  | 'PARTICIPANT';

export interface SocketUser {
  userId: string;
  role: SocketUserRole;
  expiresAt: number;
}

export interface AuthenticatedSocket extends Socket {
  data: {
    user?: SocketUser;
    expirationTimer?: ReturnType<typeof setTimeout>;
  };
}