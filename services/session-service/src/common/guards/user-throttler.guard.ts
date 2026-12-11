import { Injectable } from '@nestjs/common';

import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class UserThrottlerGuard
  extends ThrottlerGuard {

  protected async getTracker(
    req: Record<string, any>,
  ): Promise<string> {
    const userId: unknown = req.user?.userId;

    if (
      typeof userId === 'string' &&
      userId.length > 0
    ) {
      return `user:${userId}`;
    }

    return `ip:${await super.getTracker(req)}`;
  }
}