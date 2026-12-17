import './auth.css';
import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, GraduationCap, ShieldCheck } from 'lucide-react';
import ThemeToggle from '../../components/ThemeToggle';
import { authApi, cacheAuthUser } from './authApi';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(''); setNotice('');
    setLoading(true);
    try {
      const { user } = await authApi.login(email.trim().toLowerCase(), password, remember);
      cacheAuthUser(user);
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'company') navigate('/company/dashboard', { replace: true });
      else {
        const from = (location.state as { from?: string } | null)?.from;
        const safeReturn = from && from !== '/' && from.startsWith('/') && !from.startsWith('/admin') && !from.startsWith('/company') && !['/login', '/register'].includes(from) ? from : '/student-dashboard';
        navigate(safeReturn, { replace: true });
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in. Check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return <main className="auth-screen">
    <section className="auth-promo">
      <Link to="/" className="auth-brand"><span className="brand-mark"><GraduationCap size={22}/></span><span>find<span className="brand-light">internship</span><small>OPPORTUNITY STARTS HERE</small></span></Link>
      <div className="auth-promo-copy"><span className="eyebrow">YOUR NEXT CHAPTER</span><h1>Good work begins<br/>with a first step.</h1><p>Find meaningful internships, build practical skills, and move closer to a career you’re proud of.</p><div className="auth-photo"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1100&q=85" alt="Early career professionals working together"/><span><ShieldCheck size={17}/> Your next opportunity starts here.</span></div><small className="auth-promo-foot">A thoughtful place to discover what’s next.</small></div>
    </section>
    <section className="auth-form-side"><Link className="auth-back" to="/"><ArrowLeft size={15}/> Back to home</Link><ThemeToggle className="auth-theme-toggle"/><div className="login-panel">
      <span className="eyebrow">SECURE ACCOUNT ACCESS</span><h2>Welcome Back</h2><p className="login-intro">Sign in with your registered email. We’ll take you to the right place for your account.</p>
      <div className="admin-access-note"><ShieldCheck size={17}/><span><b>Role-based access</b><small>Administrator, student, and organisation accounts use the same secure sign-in.</small></span></div>
      <form onSubmit={submit}>
        <label className="auth-field">Email Address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label>
        <label className="auth-field">Password<span className="password-wrap"><input type={showPassword?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <div className="login-options"><label className="remember-choice"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Remember me</label></div>
        {error&&<p role="alert" className="login-error">{error}</p>}{notice&&<p role="status" className="login-notice">{notice}</p>}
        <button className="button login-submit" disabled={loading}>{loading?'Signing in…':'Sign In'}{!loading&&<ArrowRight size={16}/>}</button>
      </form>
      <p className="login-create">New to Find Internship? <Link to="/register">Create an account</Link></p>
      <p className="demo-note auth-demo-note">Your password is securely checked by the Find Internship account service.</p>
    </div></section>
  </main>;
}
