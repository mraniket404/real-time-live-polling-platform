import { UserRole } from '../../users/enums/user-role.enum';

interface SeedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export const seedUsers: SeedUser[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'Demo Admin',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    name: 'Demo Host One',
    email: 'host1@example.com',
    role: UserRole.HOST,
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    name: 'Demo Host Two',
    email: 'host2@example.com',
    role: UserRole.HOST,
  },

  ...Array.from({ length: 10 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(
      index + 4,
    ).padStart(12, '0')}`,
    name: `Demo Participant ${index + 1}`,
    email: `participant${index + 1}@example.com`,
    role: UserRole.PARTICIPANT,
  })),
];