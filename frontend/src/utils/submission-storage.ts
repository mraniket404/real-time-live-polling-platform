import type {
  StoredSubmission,
  SubmissionStatus,
} from '../types/submission.types';

const PREFIX =
  'livepoll.submission';

const VALID_STATUSES:
  SubmissionStatus[] = [
    'QUEUED',
    'PUBLISHED',
    'PROCESSED',
    'FAILED',
  ];

function getStorageKey(
  userId: string,
  pollId: string,
): string {
  return `${PREFIX}:${userId}:${pollId}`;
}

export function saveSubmission(
  userId: string,
  submission: StoredSubmission,
): void {
  try {
    sessionStorage.setItem(
      getStorageKey(
        userId,
        submission.pollId,
      ),
      JSON.stringify(submission),
    );
  } catch {
    // Storage may be unavailable.
    // Backend remains the source of truth.
  }
}

export function getStoredSubmission(
  userId: string,
  pollId: string,
): StoredSubmission | null {
  try {
    const value =
      sessionStorage.getItem(
        getStorageKey(
          userId,
          pollId,
        ),
      );

    if (!value) {
      return null;
    }

    const submission =
      JSON.parse(value) as StoredSubmission;

    if (
      typeof submission.submissionId !==
        'string' ||
      typeof submission.eventId !==
        'string' ||
      submission.pollId !== pollId ||
      typeof submission.submittedAt !==
        'string' ||
      !VALID_STATUSES.includes(
        submission.status,
      )
    ) {
      return null;
    }

    return submission;
  } catch {
    return null;
  }
}

export function removeStoredSubmission(
  userId: string,
  pollId: string,
): void {
  try {
    sessionStorage.removeItem(
      getStorageKey(
        userId,
        pollId,
      ),
    );
  } catch {
    // Ignore unavailable browser storage.
  }
}