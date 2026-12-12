import { Module } from '@nestjs/common';

import { ConfigModule } from '@nestjs/config';

import { JwtModule } from '@nestjs/jwt';

import { RealtimeGateway } from './realtime.gateway';

import {
  SocketAuthService,
} from './services/socket-auth.service';

import {
  RoomAuthorizationService,
} from './services/room-authorization.service';

import {
  RealtimeBroadcastService,
} from './services/realtime-broadcast.service';

@Module({
  imports: [
    ConfigModule,
    JwtModule.register({}),
  ],

  providers: [
    RealtimeGateway,
    SocketAuthService,
    RoomAuthorizationService,
    RealtimeBroadcastService,
  ],

  exports: [
    RealtimeBroadcastService,
  ],
})
export class RealtimeModule {}