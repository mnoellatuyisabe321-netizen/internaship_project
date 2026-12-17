export type ApplicationDocument={name:string;dataUrl:string};
export type ApplicationView={
 id:string|number;
 student:string;
 email:string;
 phone?:string;
 internship:string;
 internshipId:string|number;
 company:string;
 date:string;
 status:'Submitted'|'Under Review'|'Shortlisted'|'Accepted'|'Rejected';
 cv?:ApplicationDocument;
 letter?:ApplicationDocument;
};
