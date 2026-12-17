import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';
import type { UserRole } from '@prisma/client';

export type AuthUser = { id: string; email: string; name: string; role: UserRole; status: string; phone: string | null; industry: string | null };
declare global { namespace Express { interface Request { user?: AuthUser } } }

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authorization = req.get('authorization');
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    const token = bearerToken || (req.cookies?.findinternship_session as string | undefined);
    if (!token) return res.status(401).json({ error: 'Please sign in to continue.', code: 'UNAUTHENTICATED' });
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    if (typeof payload.sub !== 'string') return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, name: true, role: true, status: true, phone: true, industry: true } });
    if (!user || user.status !== 'ACTIVE') return res.status(401).json({ error: 'Your account is not active. Please contact the administrator.' });
    req.user = user;
    next();
  } catch {
    res.clearCookie('findinternship_session', { httpOnly: true, sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.', code: 'SESSION_EXPIRED' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have access to this page.' });
    next();
  };
}
