import { Router } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Prisma, UserRole } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const applicationRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 2 }, fileFilter: (_req, file, callback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!['.pdf','.doc','.docx'].includes(ext)) return callback(new Error('Upload a PDF, DOC, or DOCX document.'));
  callback(null, true);
} });
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });

type Uploaded = { url: string; publicId: string; name: string };
function uploadToCloud(file: Express.Multer.File, userId: string): Promise<Uploaded> {
  return new Promise((resolve, reject) => {
    const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    const stream = cloudinary.uploader.upload_stream({ resource_type: 'raw', type: 'authenticated', folder: `find-internship/applications/${userId}`, public_id: `${randomUUID()}-${safeName}`, use_filename: false, unique_filename: false }, (error, result) => {
      if (error || !result) return reject(error || new Error('Cloudinary upload failed.'));
      resolve({ url: result.secure_url, publicId: result.public_id, name: file.originalname });
    });
    stream.end(file.buffer);
  });
}
async function removeCloud(publicId: string) { try { await cloudinary.uploader.destroy(publicId, { resource_type: 'raw' }); } catch { /* cleanup is best effort */ } }
const applicationRow = (a: any) => ({ id: a.id, student: a.student.name, email: a.student.email, phone: a.student.phone || '', internship: a.internship.title, internshipId: a.internshipId, company: a.internship.companyName, date: a.createdAt.toISOString().slice(0, 10), status: a.status.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase()), cv: { name: a.cvName, dataUrl: '/api/applications/' + a.id + '/documents/cv' }, letter: { name: a.letterName, dataUrl: '/api/applications/' + a.id + '/documents/letter' } });
const applicationSelect = { id: true, status: true, createdAt: true, internshipId: true, cvName: true, letterName: true, student: { select: { name: true, email: true, phone: true } }, internship: { select: { title: true, companyName: true } } } as const;

applicationRouter.get('/:id/documents/:kind', requireAuth, async (req,res) => {
  const application=await prisma.application.findUnique({where:{id:String(req.params.id)},select:{studentId:true,cvPublicId:true,cvName:true,letterPublicId:true,letterName:true,internship:{select:{companyId:true}}}});
  if(!application)return res.status(404).json({error:'Application not found.'});
  const isAdmin=req.user!.role===UserRole.ADMIN;
  const isStudent=req.user!.role===UserRole.STUDENT&&application.studentId===req.user!.id;
  const isCompany=req.user!.role===UserRole.COMPANY&&application.internship.companyId===req.user!.id;
  if(!isAdmin&&!isStudent&&!isCompany)return res.status(403).json({error:'You cannot access these documents.'});
  const document=req.params.kind==='cv'?{publicId:application.cvPublicId,name:application.cvName}:req.params.kind==='letter'?{publicId:application.letterPublicId,name:application.letterName}:null;
  if(!document)return res.status(404).json({error:'Document not found.'});
  const extension=path.extname(document.name).replace('.','')||'pdf';
  const signed=cloudinary.utils.private_download_url(document.publicId,extension,{resource_type:'raw',type:'authenticated',expires_at:Math.floor(Date.now()/1000)+90,attachment:true} as any);
  res.redirect(302,signed);
});
applicationRouter.get('/mine', requireAuth, requireRole(UserRole.STUDENT), async (req, res) => {
  const records = await prisma.application.findMany({ where: { studentId: req.user!.id }, select: applicationSelect, orderBy: { createdAt: 'desc' } });
  res.json({ applications: records.map(applicationRow) });
});
applicationRouter.post('/', requireAuth, requireRole(UserRole.STUDENT), upload.fields([{ name: 'cv', maxCount: 1 }, { name: 'letter', maxCount: 1 }]), async (req, res) => {
  const parsed = z.object({ internshipId: z.string().min(1), fullName: z.string().trim().min(2).max(120), phone: z.string().trim().min(7).max(30) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Check your application details.' });
  const files = req.files as { cv?: Express.Multer.File[]; letter?: Express.Multer.File[] };
  const cvFile = files.cv?.[0], letterFile = files.letter?.[0];
  if (!cvFile || !letterFile) return res.status(400).json({ error: 'Please upload both your CV and motivation letter.' });
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) return res.status(503).json({ error: 'Document storage is not configured yet.' });
  const internship = await prisma.internship.findFirst({ where: { id: parsed.data.internshipId, status: 'ACTIVE', OR: [{ companyId: null }, { company: { status: 'ACTIVE' } }] } });
  if (!internship) return res.status(404).json({ error: 'This internship is no longer accepting applications.' });
  let cv: Uploaded | null = null, letter: Uploaded | null = null;
  try {
    const uploads = await Promise.allSettled([uploadToCloud(cvFile, req.user!.id), uploadToCloud(letterFile, req.user!.id)]);
    if (uploads[0].status === 'fulfilled') cv = uploads[0].value;
    if (uploads[1].status === 'fulfilled') letter = uploads[1].value;
    const uploadError = uploads.find(result => result.status === 'rejected');
    if (uploadError?.status === 'rejected') throw uploadError.reason;
    const record = await prisma.$transaction(async tx => {
      await tx.user.update({ where: { id: req.user!.id }, data: { name: parsed.data.fullName, phone: parsed.data.phone } });
      return tx.application.create({ data: { studentId: req.user!.id, internshipId: internship.id, cvUrl: cv!.url, cvPublicId: cv!.publicId, cvName: cv!.name, letterUrl: letter!.url, letterPublicId: letter!.publicId, letterName: letter!.name }, select: applicationSelect });
    });
    return res.status(201).json({ application: applicationRow(record) });
  } catch (error) {
    if (cv) await removeCloud(cv.publicId);
    if (letter) await removeCloud(letter.publicId);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return res.status(409).json({ error: 'You have already applied for this internship.' });
    throw error;
  }
});
