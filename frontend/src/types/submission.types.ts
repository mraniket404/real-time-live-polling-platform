export type SubmissionStatus =
  | 'QUEUED'
  | 'PUBLISHED'
  | 'PROCESSED'
  | 'FAILED';

export type SubmitAnswerRequest =
  | {
      optionIds: string[];
      ratingValue?: never;
      textAnswer?: never;
    }
  | {
      optionIds?: never;
      ratingValue: number;
      textAnswer?: never;
    }
  | {
      optionIds?: never;
      ratingValue?: never;
      textAnswer: string;
    };

export interface SubmitAnswerResponse {
  submissionId: string;
  eventId: string;
  pollId: string;
  status: SubmissionStatus;
  message: string;
  submittedAt: string;
}

export interface SubmissionStatusResponse {
  submissionId: string;
  eventId: string;
  pollId: string;
  status: SubmissionStatus;
  submittedAt: string;
  responseId?: string | null;
  processedAt?: string | null;
  errorCode?: string | null;
}

export interface StoredSubmission {
  submissionId: string;
  eventId: string;
  pollId: string;
  status: SubmissionStatus;
  submittedAt: string;
}