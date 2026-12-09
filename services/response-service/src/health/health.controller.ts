import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
} from '@nestjs/terminus';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
  ) {}

  @Get('live')
  live() {
    return {
      status: 'ok',
      service: 'response-service',
    };
  }

  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([]);
  }
}