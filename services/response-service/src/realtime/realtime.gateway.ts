import {
  Logger,
  UsePipes,
  ValidationPipe,
  HttpException,
} from '@nestjs/common';

import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets';

import type { Server } from 'socket.io';

import { REALTIME_EVENTS } from './constants/realtime-events.constants';
import { REALTIME_ROOMS } from './constants/realtime-rooms.constants';

import { JoinSessionDto } from './dto/join-session.dto';

import type {
  AuthenticatedSocket,
  SocketUser,
} from './interfaces/authenticated-socket.interface';

import { SocketAuthService } from './services/socket-auth.service';
import { RoomAuthorizationService } from './services/room-authorization.service';

@WebSocketGateway({
  transports: ['websocket'],
})
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: () =>
      new WsException('Invalid request payload'),
  }),
)
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(
    RealtimeGateway.name,
  );

  constructor(
    private readonly socketAuthService: SocketAuthService,
    private readonly roomAuthorizationService: RoomAuthorizationService,
  ) {}

  afterInit(server: Server): void {
    server.use((socket, next) => {
      const client = socket as AuthenticatedSocket;

      void this.socketAuthService
        .authenticate(client)
        .then((user) => {
          client.data.user = user;
          next();
        })
        .catch(() => {
          next(new Error('Unauthorized'));
        });
    });

    server.on('connection', (socket) => {
      const client = socket as AuthenticatedSocket;

      void this.initializeConnection(client).catch(() => {
        client.disconnect(true);
      });
    });

    this.logger.log('Realtime gateway initialized');
  }

  private async initializeConnection(
    client: AuthenticatedSocket,
  ): Promise<void> {
    const user = this.getAuthenticatedUser(client);

    const remainingTime =
      user.expiresAt - Date.now();

    if (remainingTime <= 0) {
      client.disconnect(true);
      return;
    }

    client.data.expirationTimer = setTimeout(() => {
      client.emit(REALTIME_EVENTS.AUTH_EXPIRED, {
        message: 'Authentication token expired',
      });

      client.disconnect(true);
    }, remainingTime);

    await client.join(
      REALTIME_ROOMS.user(user.userId),
    );

    this.logger.debug('Socket authenticated');
  }

  handleDisconnect(
    client: AuthenticatedSocket,
  ): void {
    if (client.data.expirationTimer) {
      clearTimeout(client.data.expirationTimer);
    }

    this.logger.debug('Socket disconnected');
  }

  @SubscribeMessage(REALTIME_EVENTS.SESSION_JOIN)
  async joinSession(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    dto: JoinSessionDto,
  ) {
    try {
      const user =
        this.getAuthenticatedUser(client);

      const authorization =
        await this.roomAuthorizationService
          .authorizeSessionJoin(
            user,
            dto.sessionId,
          );

      this.getAuthenticatedUser(client);

      if (!client.connected) {
        throw new WsException(
          'Connection unavailable',
        );
      }

      await client.join(
        REALTIME_ROOMS.session(
          authorization.sessionId,
        ),
      );

      if (authorization.canJoinHostRoom) {
        await client.join(
          REALTIME_ROOMS.host(
            authorization.sessionId,
          ),
        );
      }

      return {
        success: true,
        sessionId: authorization.sessionId,
        message: 'Session room joined',
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw new WsException(error.message);
      }

      if (error instanceof WsException) {
        throw error;
      }

      this.logger.error(
        'Session room authorization failed',
      );

      throw new WsException(
        'Unable to join session',
      );
    }
  }

  @SubscribeMessage(REALTIME_EVENTS.SESSION_LEAVE)
  async leaveSession(
    @ConnectedSocket()
    client: AuthenticatedSocket,

    @MessageBody()
    dto: JoinSessionDto,
  ) {
    this.getAuthenticatedUser(client);

    const sessionId =
      dto.sessionId.toLowerCase();

    await client.leave(
      REALTIME_ROOMS.session(sessionId),
    );

    await client.leave(
      REALTIME_ROOMS.host(sessionId),
    );

    return {
      success: true,
      sessionId,
      message: 'Session room left',
    };
  }

  private getAuthenticatedUser(
    client: AuthenticatedSocket,
  ): SocketUser {
    const user = client.data.user;

    if (
      !user ||
      user.expiresAt <= Date.now()
    ) {
      throw new WsException(
        'Unauthorized',
      );
    }

    return user;
  }
}