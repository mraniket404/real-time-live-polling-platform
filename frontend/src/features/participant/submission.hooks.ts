import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { toast } from 'sonner';

import {
  submissionApi,
} from '../../api/submission.api';

import {
  QUERY_KEYS,
} from '../../constants/query-keys';

import {
  useAuth,
} from '../../hooks/use-auth';

import {
  saveSubmission,
} from '../../utils/submission-storage';

import {
  getErrorMessage,
} from '../../utils/api-error';

import type {
  SubmitAnswerRequest,
} from '../../types/submission.types';

export function useSubmitAnswer() {
  const queryClient =
    useQueryClient();

  const { user } = useAuth();

  return useMutation({
    mutationFn: ({
      pollId,
      payload,
    }: {
      pollId: string;
      payload: SubmitAnswerRequest;
    }) =>
      submissionApi.submitAnswer(
        pollId,
        payload,
      ),

    retry: false,

    onSuccess: (submission) => {
      if (user) {
        saveSubmission(
          user.id,
          submission,
        );
      }

      queryClient.setQueryData(
        QUERY_KEYS.submissions.status(
          submission.submissionId,
        ),
        submission,
      );

      toast.success(
        'Answer received.',
      );
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error),
      );
    },
  });
}

export function useSubmissionStatus(
  submissionId: string,
) {
  return useQuery({
    queryKey:
      QUERY_KEYS.submissions.status(
        submissionId,
      ),

    queryFn: () =>
      submissionApi.getSubmissionStatus(
        submissionId,
      ),

    enabled: Boolean(submissionId),

    staleTime: 0,

    refetchOnMount: 'always',

    refetchOnWindowFocus: false,

    refetchOnReconnect: true,

    refetchInterval: false,

    retry: false,
  });
}