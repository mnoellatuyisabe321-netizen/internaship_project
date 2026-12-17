import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CheckCircle2, Clock3, GraduationCap, ShieldCheck, XCircle } from 'lucide-react';
import { authApi, cacheAuthUser, type AuthUser } from './authApi';
import type { ApplicationView } from '../application/applicationTypes';
import { apiUrl } from '../../lib/api';

function Decision({ status }: { status: ApplicationView['status'] }) {
  const approved = status === 'Accepted';
  const rejected = status === 'Rejected';
  const label = approved ? 'Approved' : rejected ? 'Rejected' : status === 'Submitted' ? 'Submitted' : status;
  const Icon = approved ? CheckCircle2 : rejected ? XCircle : Clock3;
  return <span className={'student-application-status ' + (approved ? 'approved' : rejected ? 'rejected' : 'review')}><Icon size={16}/>{label}</span>;
}

export default function StudentDashboard() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem('findinternship-auth-user') || 'null') as AuthUser | null; }
    catch { return null; }
  });
  const [applications, setApplications] = useState<ApplicationView[]>([]);
  const [loadingApplications, setLoadingApplications] = useState(true);
  const [applicationError, setApplicationError] = useState('');

  useEffect(() => {
    let active = true;
    authApi.me().then(({ user: current }) => {
      if (active) { cacheAuthUser(current); setUser(current); }
    }).catch(() => undefined);
    fetch(apiUrl('/api/applications/mine'), { credentials: 'include' })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Could not load your applications.');
        return data as { applications: ApplicationView[] };
      })
      .then(data => { if (active) setApplications(data.applications || []); })
      .catch(error => { if (active) setApplicationError(error instanceof Error ? error.message : 'Could not load your applications.'); })
      .finally(() => { if (active) setLoadingApplications(false); });
    return () => { active = false; };
  }, []);

  return <main className="student-dashboard-page"><section className="student-dashboard-card">
    <span className="student-dashboard-icon"><GraduationCap size={25}/></span>
    <span className="eyebrow">STUDENT DASHBOARD</span>
    <h1>Welcome{user?.name ? `, ${user.name}` : ' back'}.</h1>
    <p>Your account is active. Track each application and see the organisation’s latest decision here.</p>
    <div className="student-account-details">
      <span><b>Signed in as</b>{user?.email || 'Loading account…'}</span>
      <span><b>Account status</b><i><ShieldCheck size={15}/> Active</i></span>
    </div>
    <div className="student-applications-heading"><div><span className="eyebrow">APPLICATION TRACKER</span><h2>Your applications</h2><p>Review submission status and decisions from organisations.</p></div><span className="student-application-count">{applications.length}</span></div>
    {loadingApplications ? <p className="student-applications-empty">Loading your applications…</p> : applicationError ? <p className="student-applications-error" role="alert">{applicationError}</p> : applications.length ? <div className="student-application-list">{applications.map(application => <article className="student-application-row" key={application.id}>
      <span className="student-application-icon"><BriefcaseBusiness size={18}/></span>
      <div className="student-application-info"><b>{application.internship}</b><span>{application.company}</span><small>Applied {new Date(application.date + 'T12:00:00').toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
      <Decision status={application.status}/>
    </article>)}</div> : <div className="student-applications-empty"><p>You have not applied to any internships yet.</p></div>}
    <Link className="button student-explore-link" to="/internships">Explore internships <ArrowRight size={16}/></Link>
  </section></main>;
}
