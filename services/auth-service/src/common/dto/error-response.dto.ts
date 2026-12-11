import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({
    example: 401,
    description: 'HTTP status code',
  })
  statusCode!: number;

  @ApiProperty({
    example: 'UNAUTHORIZED',
    description: 'Machine-readable error code',
  })
  errorCode!: string;

  @ApiProperty({
    description: 'Error message or validation errors',
    oneOf: [
      {
        type: 'string',
        example: 'Invalid email or password',
      },
      {
        type: 'array',
        items: {
          type: 'string',
        },
        example: [
          'email must be an email',
        ],
      },
    ],
  })
  message!: string | string[];

  @ApiProperty({
    example: '2026-12-10T14:00:00.000Z',
    format: 'date-time',
  })
  timestamp!: string;

  @ApiProperty({
    example: '/api/v1/auth/login',
  })
  path!: string;

  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  requestId!: string;
}