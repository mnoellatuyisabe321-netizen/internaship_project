import { Router } from 'express';
import { InternshipStatus, UserRole } from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const internshipRouter = Router();
const toPublic = (item: any) => ({ id: item.id, title: item.title, company: item.companyName, companyId: item.companyId, companyEmail: item.company?.email || '', location: item.location, category: item.category, mode: /remote/i.test(item.location) ? 'Remote' : /hybrid/i.test(item.location) ? 'Hybrid' : 'On-site', duration: 'Internship placement', deadline: item.deadline.toLocaleDateString('en-ZA', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }), initials: item.companyName.slice(0,1).toUpperCase(), color: 'blue', description: item.description, applications: item._count?.applications || 0 });
internshipRouter.get('/stats', async (_req,res)=>{res.set('Cache-Control','public, max-age=30, stale-while-revalidate=60');const [internships,companies,students]=await Promise.all([prisma.internship.count({where:{status:'ACTIVE',OR:[{companyId:null},{company:{status:'ACTIVE'}}]}}),prisma.user.count({where:{role:UserRole.COMPANY,status:'ACTIVE'}}),prisma.user.count({where:{role:UserRole.STUDENT,status:'ACTIVE'}})]);res.json({internships,companies,students})});internshipRouter.get('/', async (_req, res) => {
  res.set('Cache-Control','public, max-age=30, stale-while-revalidate=60');
  const rows = await prisma.internship.findMany({ where: { status: 'ACTIVE', OR: [{ companyId: null }, { company: { status: 'ACTIVE' } }] }, select: { id: true, title: true, companyName: true, companyId: true, location: true, category: true, deadline: true, description: true, company: { select: { email: true } }, _count: { select: { applications: true } } }, orderBy: { createdAt: 'desc' } });
  res.json({ internships: rows.map(toPublic) });
});

export const companyRouter = Router();
companyRouter.use(requireAuth, requireRole(UserRole.COMPANY));
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
const ownListing = (item: any) => ({ id: item.id, title: item.title, company: item.companyName, companyEmail: item.company?.email || '', companyId: item.companyId, category: item.category, location: item.location, deadline: item.deadline.toISOString().slice(0,10), description: item.description, status: item.status[0]+item.status.slice(1).toLowerCase(), applications: item._count?.applications || 0 });
const appView = (a: any) => ({ id: a.id, student: a.student.name, email: a.student.email, phone: a.student.phone || '', internship: a.internship.title, internshipId: a.internshipId, company: a.internship.companyName, date: a.createdAt.toISOString().slice(0,10), status: a.status.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,(c:string)=>c.toUpperCase()), cv:{name:a.cvName,dataUrl:'/api/applications/'+a.id+'/documents/cv'}, letter:{name:a.letterName,dataUrl:'/api/applications/'+a.id+'/documents/letter'} });
const applicationSelect = { id: true, status: true, createdAt: true, internshipId: true, cvName: true, letterName: true, student: { select: { name: true, email: true, phone: true } }, internship: { select: { title: true, companyName: true } } } as const;
companyRouter.get('/internships', async (req,res) => { const rows=await prisma.internship.findMany({where:{companyId:req.user!.id},select:{id:true,title:true,companyName:true,companyId:true,category:true,location:true,deadline:true,description:true,status:true,company:{select:{email:true}},_count:{select:{applications:true}}},orderBy:{createdAt:'desc'}});res.json({internships:rows.map(ownListing)}); });
companyRouter.post('/internships', async (req,res) => {
  const parsed=z.object({title:z.string().trim().min(2).max(160),category:z.string().trim().min(2).max(100),location:z.string().trim().min(2).max(160),deadline:z.string().min(8),description:z.string().trim().max(10000).optional()}).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:parsed.error.issues[0]?.message||'Check internship details.'});
  const row=await prisma.internship.create({data:{...parsed.data,companyName:req.user!.name,companyId:req.user!.id,deadline:new Date(parsed.data.deadline+'T12:00:00Z'),description:parsed.data.description||'',status:InternshipStatus.ACTIVE},select:{id:true,title:true,companyName:true,companyId:true,category:true,location:true,deadline:true,description:true,status:true,company:{select:{email:true}},_count:{select:{applications:true}}}});res.status(201).json({internship:ownListing(row)});
});
companyRouter.patch('/internships/:id', async (req,res) => {
  const parsed=z.object({title:z.string().trim().min(2).max(160),category:z.string().trim().min(2).max(100),location:z.string().trim().min(2).max(160),deadline:z.string().min(8),description:z.string().trim().max(10000).optional()}).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:parsed.error.issues[0]?.message||'Check internship details.'});
  const updated=await prisma.internship.updateMany({where:{id:req.params.id,companyId:req.user!.id},data:{...parsed.data,deadline:new Date(parsed.data.deadline+'T12:00:00Z'),description:parsed.data.description||''}});
  if(!updated.count)return res.status(404).json({error:'Internship not found.'});
  const row=await prisma.internship.findUniqueOrThrow({where:{id:req.params.id},select:{id:true,title:true,companyName:true,companyId:true,category:true,location:true,deadline:true,description:true,status:true,company:{select:{email:true}},_count:{select:{applications:true}}}});
  res.json({internship:ownListing(row)});
});
companyRouter.delete('/internships/:id', async (req,res) => {
  const listing=await prisma.internship.findFirst({where:{id:req.params.id,companyId:req.user!.id},include:{applications:{select:{cvPublicId:true,letterPublicId:true}}}});
  if(!listing)return res.status(404).json({error:'Internship not found.'});
  await prisma.$transaction(async tx=>{await tx.application.deleteMany({where:{internshipId:listing.id}});await tx.internship.delete({where:{id:listing.id}})});
  await Promise.allSettled(listing.applications.flatMap(a=>[a.cvPublicId,a.letterPublicId].map(publicId=>cloudinary.uploader.destroy(publicId,{resource_type:'raw'}))));
  res.status(200).json({ message: 'Internship and related applications deleted successfully.' });
});
companyRouter.get('/applications', async (req,res)=>{const rows=await prisma.application.findMany({where:{internship:{companyId:req.user!.id}},select:applicationSelect,orderBy:{createdAt:'desc'}});res.json({applications:rows.map(appView)});});
companyRouter.patch('/applications/:id/status', async (req,res)=>{const parsed=z.object({status:z.enum(['UNDER_REVIEW','SHORTLISTED','ACCEPTED','REJECTED'])}).safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Choose a valid status.'});const result=await prisma.application.updateMany({where:{id:req.params.id,internship:{companyId:req.user!.id}},data:{status:parsed.data.status}});if(!result.count)return res.status(404).json({error:'Application not found.'});const row=await prisma.application.findUniqueOrThrow({where:{id:req.params.id},select:applicationSelect});res.json({application:appView(row)});});
