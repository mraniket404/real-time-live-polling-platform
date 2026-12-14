import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .email('Please enter a valid email address.')
    .max(255)
    .transform((email) => email.toLowerCase()),

  password: z
    .string()
    .min(1, 'Please enter your password.'),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Please enter at least 2 characters.')
      .max(100, 'Name cannot exceed 100 characters.'),

    email: z
      .string()
      .trim()
      .min(1, 'Please enter your email address.')
      .email('Please enter a valid email address.')
      .max(255)
      .transform((email) => email.toLowerCase()),

    password: z
      .string()
      .min(12, 'Use at least 12 characters.')
      .refine(
        (password) =>
          new TextEncoder().encode(password).length <= 72,
        'Password is too long.',
      ),

    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password.'),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: 'Passwords do not match.',
      path: ['confirmPassword'],
    },
  );

export type LoginFormValues =
  z.infer<typeof loginSchema>;

export type RegisterFormValues =
  z.infer<typeof registerSchema>;