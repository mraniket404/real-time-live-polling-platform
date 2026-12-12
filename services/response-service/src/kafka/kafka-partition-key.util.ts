
export function getResponsePartitionKey(
  pollId: string,
  participantId: string,
): string {
  return `${pollId}:${participantId}`;
}

export function getSessionPartitionKey(
  sessionId: string,
): string {
  return sessionId;
}
