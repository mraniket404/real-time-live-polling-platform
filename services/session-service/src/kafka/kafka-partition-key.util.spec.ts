
import {
  getResponsePartitionKey,
  getSessionPartitionKey,
} from './kafka-partition-key.util';

describe('Kafka Partition Key Utility', () => {
  it('should combine poll and participant IDs', () => {
    expect(
      getResponsePartitionKey(
        'poll-1',
        'participant-1',
      ),
    ).toBe('poll-1:participant-1');
  });

  it('should generate the same key for repeated inputs', () => {
    const first = getResponsePartitionKey(
      'poll-1',
      'participant-1',
    );

    const second = getResponsePartitionKey(
      'poll-1',
      'participant-1',
    );

    expect(first).toBe(second);
  });

  it('should generate different keys for different participants', () => {
    expect(
      getResponsePartitionKey(
        'poll-1',
        'participant-1',
      ),
    ).not.toBe(
      getResponsePartitionKey(
        'poll-1',
        'participant-2',
      ),
    );
  });

  it('should generate different keys for different polls', () => {
    expect(
      getResponsePartitionKey(
        'poll-1',
        'participant-1',
      ),
    ).not.toBe(
      getResponsePartitionKey(
        'poll-2',
        'participant-1',
      ),
    );
  });

  it('should use session ID as lifecycle partition key', () => {
    expect(
      getSessionPartitionKey('session-1'),
    ).toBe('session-1');
  });
});
