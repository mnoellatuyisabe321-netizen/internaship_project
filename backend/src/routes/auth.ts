import { Router, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

export const authRouter = Router();
const emailSchema = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const signupSchema = z.object({
  role: z.enum(['student', 'company']),
  name: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: z.string().trim().min(7).max(30),
  password: z.string().min(8).max(72),
  industry: z.string().trim().max(100).optional(),
});
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(72), remember: z.boolean().optional() });
const publicUser = (user: { id: string; email: string; name: string; role: UserRole; status: string; phone: string | null; industry: string | null }) => ({ id: user.id, email: user.email, name: user.name, role: user.role.toLowerCase(), status: user.status, phone: user.phone, industry: user.industry });

function setSession(res: Response, userId: string, remember = true): string {
  const token = jwt.sign({}, process.env.JWT_SECRET!, { subject: userId, expiresIn: remember ? '7d' : '12h' });
  res.cookie('findinternship_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    ...(remember ? { maxAge: 7 * 24 * 60 * 60 * 1000 } : {}),
  });
  return token;
}

authRouter.post('/signup', async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Check your details.' });
  const input = parsed.data;
  try {
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash: await bcrypt.hash(input.password, 12),
        role: input.role === 'company' ? UserRole.COMPANY : UserRole.STUDENT,
        status: input.role === 'company' ? 'PENDING' : 'ACTIVE',
        industry: input.role === 'company' ? (input.industry || 'Other') : null,
      },
      select: { id: true, email: true, name: true, role: true, status: true, phone: true, industry: true },
    });
    return res.status(201).json({ user: publicUser(user), message: input.role === 'company' ? 'Your organisation account is awaiting administrator approval.' : 'Your account has been created. Please sign in.' });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return res.status(409).json({ error: 'An account with this email already exists.' });
    throw error;
  }
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Enter a valid email and password.' });
  const { email, password, remember } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ error: 'Email or password is incorrect.' });
  if (user.status === 'PENDING') return res.status(403).json({ error: 'Your organisation account is waiting for administrator approval.', code: 'ACCOUNT_PENDING' });
  if (user.status !== 'ACTIVE') return res.status(403).json({ error: 'This account is not active. Contact the administrator.', code: 'ACCOUNT_INACTIVE' });
  const token = setSession(res, user.id, remember !== false);
  return res.json({ user: publicUser(user), token, message: 'Signed in successfully.' });
});

authRouter.get('/me', requireAuth, (req, res) => res.json({ user: req.user && publicUser(req.user) }));
authRouter.post('/logout', (_req, res) => {
  res.clearCookie('findinternship_session', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', path: '/' });
  res.status(200).json({ message: 'Signed out successfully.' });
});
