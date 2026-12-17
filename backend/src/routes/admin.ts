import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { AccountStatus, ApplicationStatus, InternshipStatus, Prisma, UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole(UserRole.ADMIN));
const personSelect = { id: true, name: true, email: true, phone: true, industry: true, skills: true, status: true, createdAt: true } as const;
const applicationSelect = { id: true, status: true, createdAt: true, internshipId: true, cvName: true, letterName: true, student: { select: { name: true, email: true, phone: true } }, internship: { select: { title: true, companyName: true } } } as const;
const internshipSelect = { id: true, title: true, companyName: true, companyId: true, category: true, location: true, deadline: true, description: true, status: true, company: { select: { email: true } }, _count: { select: { applications: true } } } as const;
const dateValue = (value: Date | string) => new Date(value).toISOString().slice(0, 10);
const userStatus = (value: AccountStatus) => value === 'ACTIVE' ? 'Active' : value === 'PENDING' ? 'Pending' : value === 'REJECTED' ? 'Rejected' : 'Inactive';
const roleCompany = (value: AccountStatus) => value === 'ACTIVE' ? 'Verified' : value === 'REJECTED' ? 'Rejected' : 'Pending';
const studentRow = (u: any) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', skills: u.skills || [], registered: dateValue(u.createdAt), status: userStatus(u.status) });
const companyRow = (u: any) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', industry: u.industry || '', registered: dateValue(u.createdAt), verification: roleCompany(u.status), status: u.status === 'ACTIVE' ? 'Active' : 'Inactive' });
const internshipRow = (i: any) => ({ id: i.id, title: i.title, company: i.companyName, companyEmail: i.company?.email || '', companyId: i.companyId, category: i.category, location: i.location, deadline: dateValue(i.deadline), description: i.description, status: i.status[0] + i.status.slice(1).toLowerCase(), applications: i._count?.applications || 0 });
const applicationRow = (a: any) => ({ id: a.id, student: a.student.name, email: a.student.email, phone: a.student.phone || '', internship: a.internship.title, internshipId: a.internshipId, company: a.internship.companyName, date: dateValue(a.createdAt), status: a.status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase()), cv: { name: a.cvName, dataUrl: '/api/applications/' + a.id + '/documents/cv' }, letter: { name: a.letterName, dataUrl: '/api/applications/' + a.id + '/documents/letter' } });
const accountInput = z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().email().transform(v => v.toLowerCase()), phone: z.string().trim().min(7).max(30).optional().or(z.literal('')), password: z.string().min(8).max(72).optional(), status: z.enum(['Active', 'Inactive', 'Pending', 'Rejected']).optional(), industry: z.string().trim().max(100).optional(), skills: z.array(z.string().trim().min(1).max(60)).max(40).optional() });
const studentInput = z.object({ name: z.string().trim().min(2).max(120), email: z.string().trim().email().transform(v => v.toLowerCase()), phone: z.string().trim().min(7).max(30).optional().or(z.literal('')), password: z.string().min(8).max(72).optional(), status: z.enum(['Active', 'Inactive', 'Pending', 'Rejected']).optional(), skills: z.array(z.string().trim().min(1).max(60)).max(40).optional() });
const internshipInput = z.object({ title: z.string().trim().min(2).max(160), company: z.string().trim().min(2).max(160), companyId: z.string().optional(), category: z.string().trim().min(2).max(100), location: z.string().trim().min(2).max(160), deadline: z.string().min(8), description: z.string().trim().max(10000).optional(), status: z.enum(['Active', 'Pending', 'Rejected', 'Closed']).optional() });
const appStatuses: Record<string, ApplicationStatus> = { Submitted: 'SUBMITTED', 'Under Review': 'UNDER_REVIEW', Shortlisted: 'SHORTLISTED', Accepted: 'ACCEPTED', Rejected: 'REJECTED' };
const internshipStatuses: Record<string, InternshipStatus> = { Active: 'ACTIVE', Pending: 'PENDING', Rejected: 'REJECTED', Closed: 'CLOSED' };

adminRouter.get('/overview', async (_req, res) => {
  const [students, companies, internships, applications, pendingCompanies, pendingInternships, pendingApplications, recentApplications, recentInternships] = await Promise.all([
    prisma.user.count({ where: { role: UserRole.STUDENT } }), prisma.user.count({ where: { role: UserRole.COMPANY } }),
    prisma.internship.count(), prisma.application.count(),
    prisma.user.count({ where: { role: UserRole.COMPANY, status: 'PENDING' } }),
    prisma.internship.count({ where: { status: 'PENDING' } }), prisma.application.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } } }),
    prisma.application.findMany({ take: 5, orderBy: { createdAt: 'desc' }, select: applicationSelect }),
    prisma.internship.findMany({ take: 5, orderBy: { createdAt: 'desc' }, select: internshipSelect }),
  ]);
  res.json({ stats: { students, companies, internships, applications, pendingCompanies, pendingInternships, pendingApplications }, recentApplications: recentApplications.map(applicationRow), recentInternships: recentInternships.map(internshipRow) });
});

adminRouter.get('/students', async (_req, res) => {
  const rows = await prisma.user.findMany({ where: { role: UserRole.STUDENT }, orderBy: { createdAt: 'desc' }, select: personSelect });
  res.json({ students: rows.map(studentRow) });
});
// Email-based management endpoints avoid needing callers to copy database IDs.
adminRouter.get('/students/by-email', async (req, res) => {
  const parsed = z.string().trim().email().safeParse(req.query.email);
  if (!parsed.success) return res.status(400).json({ error: 'Provide a valid student email address.' });
  const row = await prisma.user.findFirst({ where: { email: parsed.data.toLowerCase(), role: UserRole.STUDENT }, select: personSelect });
  if (!row) return res.status(404).json({ error: 'Student not found for that email address.' });
  return res.json({ student: studentRow(row) });
});
adminRouter.patch('/students/by-email', async (req, res) => {
  const email = z.string().trim().email().safeParse(req.query.email);
  if (!email.success) return res.status(400).json({ error: 'Provide the current email address of the student to update.' });
  const parsed = studentInput.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check student details.' });
  const existing = await prisma.user.findFirst({ where: { email: email.data.toLowerCase(), role: UserRole.STUDENT }, select: { id: true } });
  if (!existing) return res.status(404).json({ error: 'Student not found for that email address.' });
  const data = parsed.data;
  try {
    const u = await prisma.user.update({ where: { id: existing.id }, data: { ...(data.name !== undefined ? { name: data.name } : {}), ...(data.email !== undefined ? { email: data.email } : {}), ...(data.phone !== undefined ? { phone: data.phone || null } : {}), ...(data.skills !== undefined ? { skills: data.skills } : {}), ...(data.status !== undefined ? { status: ({ Active: 'ACTIVE', Inactive: 'INACTIVE', Pending: 'PENDING', Rejected: 'REJECTED' } as const)[data.status] } : {}), ...(data.password !== undefined ? { passwordHash: await bcrypt.hash(data.password, 12) } : {}) }, select: personSelect });
    return res.json({ message: 'Student updated successfully.', student: studentRow(u) });
  } catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return res.status(409).json({ error: 'That email is already in use.' }); throw e; }
});
adminRouter.delete('/students/by-email', async (req, res) => {
  const parsed = z.string().trim().email().safeParse(req.query.email);
  if (!parsed.success) return res.status(400).json({ error: 'Provide a valid student email address.' });
  const result = await prisma.user.deleteMany({ where: { email: parsed.data.toLowerCase(), role: UserRole.STUDENT } });
  if (!result.count) return res.status(404).json({ error: 'Student not found for that email address.' });
  return res.status(200).json({ message: 'Student deleted successfully.' });
});
adminRouter.get('/students/:id', async (req, res) => {
  const row = await prisma.user.findFirst({ where: { id: req.params.id, role: UserRole.STUDENT }, select: personSelect });
  if (!row) return res.status(404).json({ error: 'Student not found.' });
  return res.json({ student: studentRow(row) });
});
adminRouter.post('/students', async (req, res) => {
  const parsed = studentInput.extend({ password: z.string().min(8).max(72) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check student details.' });
  try {
    const u = await prisma.user.create({ data: { name: parsed.data.name, email: parsed.data.email, phone: parsed.data.phone || null, passwordHash: await bcrypt.hash(parsed.data.password, 12), role: UserRole.STUDENT, status: parsed.data.status === undefined ? 'ACTIVE' : ({ Active: 'ACTIVE', Inactive: 'INACTIVE', Pending: 'PENDING', Rejected: 'REJECTED' } as const)[parsed.data.status], skills: parsed.data.skills || [] }, select: personSelect });
    res.status(201).json({ student: studentRow(u) });
  } catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return res.status(409).json({ error: 'An account already uses this email.' }); throw e; }
});
adminRouter.patch('/students/:id', async (req, res) => {
  const parsed = studentInput.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check student details.' });
  const data = parsed.data;
  try {
    const u = await prisma.user.update({ where: { id: req.params.id, role: UserRole.STUDENT }, data: { ...(data.name !== undefined ? { name: data.name } : {}), ...(data.email !== undefined ? { email: data.email } : {}), ...(data.phone !== undefined ? { phone: data.phone || null } : {}), ...(data.skills !== undefined ? { skills: data.skills } : {}), ...(data.status !== undefined ? { status: ({ Active: 'ACTIVE', Inactive: 'INACTIVE', Pending: 'PENDING', Rejected: 'REJECTED' } as const)[data.status] } : {}), ...(data.password !== undefined ? { passwordHash: await bcrypt.hash(data.password, 12) } : {}) }, select: personSelect });
    res.json({ student: studentRow(u) });
  } catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') return res.status(404).json({ error: 'Student not found.' }); if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return res.status(409).json({ error: 'That email is already in use.' }); throw e; }
});
adminRouter.delete('/students/:id', async (req, res) => { await prisma.user.deleteMany({ where: { id: req.params.id, role: UserRole.STUDENT } }); res.status(200).json({ message: 'Student deleted successfully.' }); });

adminRouter.get('/companies', async (_req, res) => {
  const rows = await prisma.user.findMany({ where: { role: UserRole.COMPANY }, orderBy: { createdAt: 'desc' }, select: personSelect });
  res.json({ companies: rows.map(companyRow) });
});
adminRouter.post('/companies', async (req, res) => {
  const parsed = accountInput.extend({ password: z.string().min(8).max(72) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check organisation details.' });
  try {
    const status: AccountStatus = parsed.data.status === 'Active' ? 'ACTIVE' : parsed.data.status === 'Rejected' ? 'REJECTED' : 'PENDING';
    const u = await prisma.user.create({ data: { name: parsed.data.name, email: parsed.data.email, phone: parsed.data.phone || null, passwordHash: await bcrypt.hash(parsed.data.password, 12), industry: parsed.data.industry || 'Other', role: UserRole.COMPANY, status }, select: personSelect });
    res.status(201).json({ company: companyRow(u) });
  } catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return res.status(409).json({ error: 'An account already uses this email.' }); throw e; }
});
adminRouter.patch('/companies/:id', async (req, res) => {
  const parsed = accountInput.partial().extend({ verification: z.enum(['Pending', 'Verified', 'Rejected']).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check organisation details.' });
  const data = parsed.data;
  try {
    const status = data.verification ? data.verification === 'Verified' ? 'ACTIVE' : data.verification === 'Rejected' ? 'REJECTED' : 'PENDING' : data.status ? data.status === 'Active' ? 'ACTIVE' : 'INACTIVE' : undefined;
    const u = await prisma.user.update({ where: { id: req.params.id, role: UserRole.COMPANY }, data: { ...(data.name !== undefined ? { name: data.name } : {}), ...(data.email !== undefined ? { email: data.email } : {}), ...(data.phone !== undefined ? { phone: data.phone || null } : {}), ...(data.industry !== undefined ? { industry: data.industry } : {}), ...(status ? { status } : {}) , ...(data.password ? { passwordHash: await bcrypt.hash(data.password, 12) } : {}) }, select: personSelect });
    res.json({ company: companyRow(u) });
  } catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') return res.status(404).json({ error: 'Organisation not found.' }); if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return res.status(409).json({ error: 'That email is already in use.' }); throw e; }
});
adminRouter.patch('/companies/:id/status', async (req, res) => {
  const parsed = z.object({ status: z.enum(['ACTIVE', 'REJECTED', 'PENDING']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Choose a valid organisation status.' });
  const existing = await prisma.user.findFirst({ where: { id: req.params.id, role: UserRole.COMPANY } });
  if (!existing) return res.status(404).json({ error: 'Organisation account not found.' });
  const u = await prisma.user.update({ where: { id: existing.id }, data: { status: parsed.data.status }, select: personSelect });
  res.json({ company: companyRow(u) });
});
adminRouter.delete('/companies/:id', async (req, res) => { await prisma.user.deleteMany({ where: { id: req.params.id, role: UserRole.COMPANY } }); res.status(200).json({ message: 'Organisation deleted successfully.' }); });

adminRouter.get('/internships', async (_req, res) => {
  const rows = await prisma.internship.findMany({ orderBy: { createdAt: 'desc' }, select: internshipSelect });
  res.json({ internships: rows.map(internshipRow) });
});
adminRouter.post('/internships', async (req, res) => {
  const parsed = internshipInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check internship details.' });
  const input = parsed.data; const company = input.companyId ? await prisma.user.findFirst({ where: { id: input.companyId, role: UserRole.COMPANY } }) : await prisma.user.findFirst({ where: { name: input.company, role: UserRole.COMPANY } });
  const row = await prisma.internship.create({ data: { title: input.title, companyName: input.company, companyId: company?.id || null, category: input.category, location: input.location, deadline: new Date(input.deadline + 'T12:00:00Z'), description: input.description || '', status: internshipStatuses[input.status || (company ? 'Pending' : 'Active')] }, select: internshipSelect });
  res.status(201).json({ internship: internshipRow(row) });
});
adminRouter.patch('/internships/:id', async (req, res) => {
  const parsed = internshipInput.partial().safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check internship details.' });
  const d = parsed.data; const company = d.company ? await prisma.user.findFirst({ where: { name: d.company, role: UserRole.COMPANY } }) : null;
  try { const row = await prisma.internship.update({ where: { id: req.params.id }, data: { ...(d.title ? { title: d.title } : {}), ...(d.company ? { companyName: d.company, companyId: company?.id || null } : {}), ...(d.category ? { category: d.category } : {}), ...(d.location ? { location: d.location } : {}), ...(d.deadline ? { deadline: new Date(d.deadline + 'T12:00:00Z') } : {}), ...(d.description !== undefined ? { description: d.description } : {}), ...(d.status ? { status: internshipStatuses[d.status] } : {}) }, select: internshipSelect }); res.json({ internship: internshipRow(row) }); }
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') return res.status(404).json({ error: 'Internship not found.' }); throw e; }
});
adminRouter.delete('/internships/:id', async (req, res) => { await prisma.internship.deleteMany({ where: { id: req.params.id } }); res.status(200).json({ message: 'Internship deleted successfully.' }); });

adminRouter.get('/applications', async (req, res) => {
  const internshipId = typeof req.query.internshipId === 'string' ? req.query.internshipId : undefined;
  const rows = await prisma.application.findMany({ where: internshipId ? { internshipId } : undefined, orderBy: { createdAt: 'desc' }, select: applicationSelect });
  res.json({ applications: rows.map(applicationRow) });
});
adminRouter.patch('/applications/:id/status', async (req, res) => {
  const parsed = z.object({ status: z.enum(['Submitted', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Choose a valid application status.' });
  const row = await prisma.application.update({ where: { id: req.params.id }, data: { status: appStatuses[parsed.data.status] }, select: applicationSelect });
  res.json({ application: applicationRow(row) });
});

adminRouter.get('/taxonomy', async (_req, res) => {
  const [categories, skills] = await Promise.all([prisma.category.findMany({ orderBy: { name: 'asc' } }), prisma.skill.findMany({ orderBy: { name: 'asc' } })]);
  res.json({ categories, skills });
});
adminRouter.post('/taxonomy/:kind', async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(100) }).safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Enter a valid name.' });
  try { const item = req.params.kind === 'categories' ? await prisma.category.create({ data: { name: parsed.data.name } }) : req.params.kind === 'skills' ? await prisma.skill.create({ data: { name: parsed.data.name } }) : null; if (!item) return res.status(404).json({ error: 'Taxonomy type not found.' }); return res.status(201).json({ item }); }
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return res.status(409).json({ error: 'That item already exists.' }); throw e; }
});
adminRouter.patch('/taxonomy/:kind/:id', async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(100) }).safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Enter a valid name.' });
  try { const item = req.params.kind === 'categories' ? await prisma.category.update({ where: { id: req.params.id }, data: { name: parsed.data.name } }) : req.params.kind === 'skills' ? await prisma.skill.update({ where: { id: req.params.id }, data: { name: parsed.data.name } }) : null; if (!item) return res.status(404).json({ error: 'Taxonomy type not found.' }); return res.json({ item }); }
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') return res.status(404).json({ error: 'Item not found.' }); throw e; }
});
adminRouter.delete('/taxonomy/:kind/:id', async (req, res) => {
  if (req.params.kind === 'categories') await prisma.category.deleteMany({ where: { id: req.params.id } }); else if (req.params.kind === 'skills') await prisma.skill.deleteMany({ where: { id: req.params.id } }); else return res.status(404).json({ error: 'Taxonomy type not found.' }); res.status(200).json({ message: 'Taxonomy item deleted successfully.' });
});

adminRouter.get('/settings', async (req, res) => { const prefs = await prisma.adminPreference.upsert({ where: { adminId: req.user!.id }, create: { adminId: req.user!.id }, update: {} }); res.json({ emailAlerts: prefs.emailAlerts, weeklySummary: prefs.weeklySummary, admin: { name: req.user!.name, email: req.user!.email } }); });
adminRouter.patch('/settings', async (req, res) => { const parsed = z.object({ emailAlerts: z.boolean(), weeklySummary: z.boolean() }).safeParse(req.body); if (!parsed.success) return res.status(400).json({ error: 'Invalid settings.' }); const prefs = await prisma.adminPreference.upsert({ where: { adminId: req.user!.id }, create: { adminId: req.user!.id, ...parsed.data }, update: parsed.data }); res.json(prefs); });

adminRouter.get('/reports/:type', async (req, res) => {
  const type = req.params.type.toLowerCase();
  if (type === 'students') return res.json({ rows: (await prisma.user.findMany({ where: { role: UserRole.STUDENT }, orderBy: { createdAt: 'desc' }, select: personSelect })).map(studentRow) });
  if (type === 'companies') return res.json({ rows: (await prisma.user.findMany({ where: { role: UserRole.COMPANY }, orderBy: { createdAt: 'desc' }, select: personSelect })).map(companyRow) });
  if (type === 'internships') return res.json({ rows: (await prisma.internship.findMany({ select: internshipSelect, orderBy: { createdAt: 'desc' } })).map(internshipRow) });
  if (type === 'applications') return res.json({ rows: (await prisma.application.findMany({ select: applicationSelect, orderBy: { createdAt: 'desc' } })).map(applicationRow) });
  return res.status(404).json({ error: 'Report type not found.' });
});
