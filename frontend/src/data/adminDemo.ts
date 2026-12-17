export type AccountRole = 'student' | 'company' | 'admin';
export type RowStatus = 'Active' | 'Pending' | 'Rejected' | 'Closed' | 'Submitted' | 'Under Review' | 'Shortlisted' | 'Accepted';
export type StudentRecord = { id:number; name:string; email:string; phone?:string; skills:string[]; registered:string; status:'Active'|'Inactive' };
export type CompanyRecord = { id:number; name:string; email:string; phone?:string; industry:string; registered:string; verification:'Verified'|'Pending'|'Rejected'; status:'Active'|'Inactive' };
export type InternshipRecord = { id:number; title:string; company:string; category:string; location:string; deadline:string; companyEmail?:string; status:'Active'|'Pending'|'Rejected'|'Closed'; applications:number };
export type ApplicationRecord = { id:number; student:string; email:string; internship:string; company:string; date:string; status:'Submitted'|'Under Review'|'Shortlisted'|'Accepted'|'Rejected' };
export const demoAccounts = {
  admin: { email:'admin@findinternship.co.za', password:'Admin123!', role:'admin' as const },
  student: { email:'student@findinternship.co.za', password:'Student123!', role:'student' as const },
  company: { email:'company@findinternship.co.za', password:'Company123!', role:'company' as const },
};
export const initialStudents:StudentRecord[] = [
  {id:1,name:'Amara Mokoena',email:'amara.mokoena@email.com',skills:['React','UI/UX','Figma'],registered:'2026-06-12',status:'Active'},
  {id:2,name:'Liam Nkosi',email:'liam.nkosi@email.com',skills:['Python','SQL','Excel'],registered:'2026-06-11',status:'Active'},
  {id:3,name:'Naledi Dlamini',email:'naledi.d@email.com',skills:['Marketing','Writing','SEO'],registered:'2026-06-10',status:'Active'},
  {id:4,name:'Ethan Jacobs',email:'ethan.j@email.com',skills:['JavaScript','Node.js'],registered:'2026-06-08',status:'Inactive'},
  {id:5,name:'Zanele Khumalo',email:'zanele.k@email.com',skills:['Research','Power BI'],registered:'2026-06-06',status:'Active'},
  {id:6,name:'Noah van der Merwe',email:'noah.vdm@email.com',skills:['Design','Prototyping'],registered:'2026-06-03',status:'Active'},
  {id:7,name:'Aisha Patel',email:'aisha.patel@email.com',skills:['Finance','Excel'],registered:'2026-05-29',status:'Active'},
  {id:8,name:'Thabo Molefe',email:'thabo.m@email.com',skills:['Cybersecurity','Linux'],registered:'2026-05-25',status:'Inactive'},
];
export const initialCompanies:CompanyRecord[] = [
  {id:1,name:'Cape Digital Studio',email:'people@capedigital.co.za',industry:'Technology',registered:'2026-06-12',verification:'Verified',status:'Active'},
  {id:2,name:'Ubuntu Financial Group',email:'talent@ubuntufin.co.za',industry:'Financial services',registered:'2026-06-10',verification:'Pending',status:'Active'},
  {id:3,name:'Greenline Consulting',email:'careers@greenline.co.za',industry:'Consulting',registered:'2026-06-08',verification:'Verified',status:'Active'},
  {id:4,name:'Mosaic Creative Co.',email:'hello@mosaiccreative.co.za',industry:'Design',registered:'2026-06-05',verification:'Pending',status:'Active'},
  {id:5,name:'Kopano Health',email:'people@kopanohealth.co.za',industry:'Healthcare',registered:'2026-05-30',verification:'Rejected',status:'Inactive'},
];
export const initialInternships:InternshipRecord[] = [
  {id:1,title:'Frontend Developer Intern',company:'Cape Digital Studio',category:'Software development',location:'Cape Town · Hybrid',deadline:'2026-07-20',status:'Active',applications:28},
  {id:2,title:'Junior Data Analyst',company:'Ubuntu Financial Group',category:'Data analysis',location:'Johannesburg · On-site',deadline:'2026-07-24',status:'Pending',applications:16},
  {id:3,title:'UX Design Intern',company:'Mosaic Creative Co.',category:'UI/UX design',location:'Remote',deadline:'2026-07-28',status:'Pending',applications:12},
  {id:4,title:'Cybersecurity Trainee',company:'Greenline Consulting',category:'Cybersecurity',location:'Pretoria · Hybrid',deadline:'2026-08-01',status:'Active',applications:21},
  {id:5,title:'Digital Marketing Assistant',company:'Cape Digital Studio',category:'Digital marketing',location:'Cape Town · Hybrid',deadline:'2026-07-22',status:'Active',applications:19},
  {id:6,title:'Business Operations Intern',company:'Kopano Health',category:'Business & admin',location:'Durban · On-site',deadline:'2026-07-18',status:'Rejected',applications:0},
  {id:7,title:'Product Design Intern',company:'Mosaic Creative Co.',category:'UI/UX design',location:'Remote',deadline:'2026-08-05',status:'Active',applications:9},
  {id:8,title:'Python Developer Intern',company:'Greenline Consulting',category:'Software development',location:'Johannesburg · Hybrid',deadline:'2026-08-10',status:'Active',applications:14},
  {id:9,title:'Finance Graduate Intern',company:'Ubuntu Financial Group',category:'Business & admin',location:'Johannesburg · On-site',deadline:'2026-07-30',status:'Closed',applications:32},
  {id:10,title:'Social Media Intern',company:'Cape Digital Studio',category:'Digital marketing',location:'Remote',deadline:'2026-08-12',status:'Pending',applications:4},
];
export const initialApplications:ApplicationRecord[] = [
  {id:1,student:'Amara Mokoena',email:'amara.mokoena@email.com',internship:'Frontend Developer Intern',company:'Cape Digital Studio',date:'2026-06-15',status:'Under Review'},
  {id:2,student:'Liam Nkosi',email:'liam.nkosi@email.com',internship:'Junior Data Analyst',company:'Ubuntu Financial Group',date:'2026-06-15',status:'Submitted'},
  {id:3,student:'Naledi Dlamini',email:'naledi.d@email.com',internship:'Digital Marketing Assistant',company:'Cape Digital Studio',date:'2026-06-14',status:'Shortlisted'},
  {id:4,student:'Ethan Jacobs',email:'ethan.j@email.com',internship:'Frontend Developer Intern',company:'Cape Digital Studio',date:'2026-06-14',status:'Submitted'},
  {id:5,student:'Zanele Khumalo',email:'zanele.k@email.com',internship:'Junior Data Analyst',company:'Ubuntu Financial Group',date:'2026-06-13',status:'Accepted'},
  {id:6,student:'Noah van der Merwe',email:'noah.vdm@email.com',internship:'UX Design Intern',company:'Mosaic Creative Co.',date:'2026-06-13',status:'Under Review'},
  {id:7,student:'Aisha Patel',email:'aisha.patel@email.com',internship:'Finance Graduate Intern',company:'Ubuntu Financial Group',date:'2026-06-12',status:'Rejected'},
  {id:8,student:'Thabo Molefe',email:'thabo.m@email.com',internship:'Cybersecurity Trainee',company:'Greenline Consulting',date:'2026-06-12',status:'Submitted'},
  {id:9,student:'Amara Mokoena',email:'amara.mokoena@email.com',internship:'UX Design Intern',company:'Mosaic Creative Co.',date:'2026-06-11',status:'Shortlisted'},
  {id:10,student:'Liam Nkosi',email:'liam.nkosi@email.com',internship:'Python Developer Intern',company:'Greenline Consulting',date:'2026-06-10',status:'Under Review'},
  {id:11,student:'Naledi Dlamini',email:'naledi.d@email.com',internship:'Social Media Intern',company:'Cape Digital Studio',date:'2026-06-09',status:'Submitted'},
  {id:12,student:'Ethan Jacobs',email:'ethan.j@email.com',internship:'Business Operations Intern',company:'Kopano Health',date:'2026-06-08',status:'Rejected'},
];
export const recentActivities = [
  {title:'New student registered',detail:'Amara Mokoena created a student profile',time:'12 minutes ago',kind:'student'},
  {title:'Company verification requested',detail:'Ubuntu Financial Group submitted documents',time:'48 minutes ago',kind:'company'},
  {title:'Internship submitted for review',detail:'Junior Data Analyst · Ubuntu Financial Group',time:'2 hours ago',kind:'internship'},
  {title:'Application received',detail:'Liam Nkosi applied for Junior Data Analyst',time:'3 hours ago',kind:'application'},
  {title:'Listing published',detail:'Cybersecurity Trainee · Greenline Consulting',time:'Yesterday',kind:'internship'},
  {title:'Student profile updated',detail:'Naledi Dlamini added new skills',time:'Yesterday',kind:'student'},
];
export const monthlyApplications = [38,52,46,68,73,91,84,110,98,126,139,158];
export const monthlyRegistrations = [24,31,29,42,48,54,61,58,72,84,89,104];
export const categoryDistribution = [
  {name:'Technology',value:32,color:'#0878E8'},{name:'Data',value:23,color:'#0F766E'},
  {name:'Design',value:18,color:'#EAB84A'},{name:'Marketing',value:15,color:'#79A9E8'},
  {name:'Business',value:12,color:'#9AA8BA'},
];
export const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
