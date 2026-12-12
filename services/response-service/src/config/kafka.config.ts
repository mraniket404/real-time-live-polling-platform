
import { ConfigService } from '@nestjs/config';
import { KafkaConfig, logLevel } from 'kafkajs';

function getPositiveInteger(
  configService: ConfigService,
  key: string,
): number {
  const rawValue = configService.getOrThrow<string>(key);

  const value = Number(rawValue);

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(
      `${key} must be a positive integer`,
    );
  }

  return value;
}

export function getKafkaConfig(
  configService: ConfigService,
): KafkaConfig {
  const brokers = configService
    .getOrThrow<string>('KAFKA_BROKERS')
    .split(',')
    .map((broker) => broker.trim())
    .filter(Boolean);

  if (brokers.length === 0) {
    throw new Error(
      'At least one Kafka broker is required',
    );
  }

  const clientId = configService
    .getOrThrow<string>('KAFKA_CLIENT_ID')
    .trim();

  if (!clientId) {
    throw new Error(
      'Kafka client ID is required',
    );
  }

  return {
    clientId,
    brokers,

    connectionTimeout: getPositiveInteger(
      configService,
      'KAFKA_CONNECTION_TIMEOUT',
    ),

    requestTimeout: getPositiveInteger(
      configService,
      'KAFKA_REQUEST_TIMEOUT',
    ),

    retry: {
      retries: getPositiveInteger(
        configService,
        'KAFKA_RETRY_COUNT',
      ),

      initialRetryTime: getPositiveInteger(
        configService,
        'KAFKA_RETRY_INITIAL_TIME',
      ),
    },

    logLevel: logLevel.INFO,
  };
}
