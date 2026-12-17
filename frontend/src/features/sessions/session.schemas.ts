import { z } from 'zod';

export const createSessionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Enter at least 3 characters.')
    .max(200, 'Title cannot exceed 200 characters.'),

  description: z
    .string()
    .trim()
    .max(
      2000,
      'Description cannot exceed 2000 characters.',
    ),

  scheduledAt: z
    .string()
    .refine(
      (value) => {
        if (!value) {
          return true;
        }

        const date = new Date(value);

        return (
          Number.isFinite(date.getTime()) &&
          date.getTime() > Date.now()
        );
      },
      {
        message: 'Choose a future date and time.',
      },
    ),
});

export type CreateSessionFormValues =
  z.infer<typeof createSessionSchema>;