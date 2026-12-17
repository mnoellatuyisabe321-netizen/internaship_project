import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

export const prisma = new PrismaClient();

export async function ensureAdminAccount() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters in backend/.env');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: { name: 'Administrator', passwordHash, role: UserRole.ADMIN, status: 'ACTIVE' },
    create: { name: 'Administrator', email, passwordHash, role: UserRole.ADMIN, status: 'ACTIVE' },
  });
  await Promise.all([
    prisma.category.createMany({ data: ['Software development','Cybersecurity','UI/UX design','Data analysis','Digital marketing','Business & admin'].map(name => ({ name })), skipDuplicates: true }),
    prisma.skill.createMany({ data: ['React','TypeScript','Python','SQL','Figma','SEO','Excel','Cybersecurity'].map(name => ({ name })), skipDuplicates: true }),
    prisma.adminPreference.upsert({ where: { adminId: admin.id }, create: { adminId: admin.id }, update: {} }),
  ]);
}
