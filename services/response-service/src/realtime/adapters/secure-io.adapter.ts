import type {
  INestApplicationContext,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import { IoAdapter } from '@nestjs/platform-socket.io';

import type {
  Server,
  ServerOptions,
} from 'socket.io';

import {
  getWebSocketConfig,
} from '../../config/websocket.config';

export class SecureIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly configService: ConfigService,
  ) {
    super(app);
  }

  override createIOServer(
    port: number,
    options?: ServerOptions,
  ): Server {
    const config = getWebSocketConfig(
      this.configService,
    );

    const allowedOrigins = new Set(
      config.allowedOrigins,
    );

    return super.createIOServer(port, {
      ...options,

      transports: ['websocket'],

      pingInterval: config.pingInterval,

      pingTimeout: config.pingTimeout,

      maxHttpBufferSize:
        config.maxHttpBufferSize,

      cors: {
        origin: config.allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: false,
      },

      allowRequest: (request, callback) => {
        const origin = request.headers.origin;

        if (
          typeof origin !== 'string' ||
          !allowedOrigins.has(origin)
        ) {
          callback('Origin not allowed', false);
          return;
        }

        callback(null, true);
      },

      perMessageDeflate: false,
    } as ServerOptions) as Server;
  }
}