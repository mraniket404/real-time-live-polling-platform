import { z } from 'zod';

export const joinSessionSchema = z.object({
  joinCode: z
    .string()
    .trim()
    .toUpperCase()
    .length(
      6,
      'Enter the six-character session code.',
    )
    .regex(
      /^[A-Z0-9]{6}$/,
      'Enter a valid session code.',
    ),
});

export type JoinSessionFormValues =
  z.infer<typeof joinSessionSchema>;