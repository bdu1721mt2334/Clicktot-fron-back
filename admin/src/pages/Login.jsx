import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { Icon, Logo } from '../components/ui.jsx';

// The four tiles of the logo (static). Colors match the logo: red t, green o, navy t, amber s.
const TILES = [['t', '#f02028', -7], ['o', '#5cbf38', 5], ['t', '#003c98', -4], ['s', '#f8a000', 6]];
const POINTS = ['Every business enquiry, tracked to a result', 'Career applications and resumes, kept private', 'Access by role, with a full activity trail'];

export default function Login() {
  const { login, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(''); setMessage('');
    try {
      await login(email, password);
    } catch (e) {
      setErr(
        e.code === 'auth/too-many-requests'
          ? 'Too many attempts. Wait a few minutes, then try again.'
          : e.code?.startsWith('auth/')
            ? 'That email and password do not match. Check both and try again.'
            : e.message || 'Sign-in failed. Try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    setErr(''); setMessage('');
    if (!email.trim()) { setErr('Enter your email address first, then choose "Forgot password".'); return; }
    setBusy(true);
    try { await resetPassword(email); } catch { /* same message either way: never reveal which accounts exist */ }
    setMessage('If that email has an account, a reset link is on its way.');
    setBusy(false);
  };

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col justify-between overflow-hidden bg-side px-7 py-8 text-white sm:px-12 lg:px-16 lg:py-14">
        <div className="inline-flex w-fit rounded-lg bg-paper px-4 py-2.5"><Logo className="h-10" /></div>

        <div className="my-10 lg:my-0">
          <div className="login-tiles mb-10 grid grid-cols-2 gap-3 lg:gap-4" aria-hidden="true">
            {TILES.map(([ch, bg, r], i) => (
              <div key={i} className="tile aspect-square rounded-lg" style={{ '--r': `${r}deg`, '--i': i, background: bg }}>
                <span className="flex h-full w-full items-center justify-center font-display text-[clamp(2.5rem,7vw,5rem)] leading-none" style={{ color: '#fff' }}>{ch}</span>
              </div>
            ))}
          </div>
          <h2 className="max-w-md font-display text-3xl leading-tight lg:text-4xl">Everything ClickTots needs to run day to day.</h2>
          <ul className="login-bullets mt-6 max-w-md space-y-3 text-[15px] text-white/75">
            {POINTS.map((p) => <li key={p} className="flex gap-3"><Icon name="arrow" size={18} className="mt-0.5 text-[#5aa8ff]" />{p}</li>)}
          </ul>
        </div>

        <p className="hidden text-xs text-white/50 lg:block">© {new Date().getFullYear()} ClickTots Technologies</p>
      </section>

      <section className="flex items-center justify-center px-7 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-4xl leading-tight">Welcome back</h1>
          <p className="mt-2 text-[15px] text-mute">Sign in with the email address your administrator approved.</p>

          <div className="mt-6 space-y-3" aria-live="polite">
            {err && <p role="alert" className="rounded-lg border border-tred/30 bg-tred/5 px-4 py-3 text-[15px]">{err}</p>}
            {message && <p role="status" className="rounded-lg border border-ok/30 bg-ok/5 px-4 py-3 text-[15px]">{message}</p>}
          </div>

          <form onSubmit={go} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email address</label>
              <div className="relative">
                <Icon name="mail" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
                <input id="email" type="email" className="input !pl-11" placeholder="name@clicktots.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label htmlFor="password" className="text-sm font-semibold">Password</label>
                <button type="button" className="text-sm font-medium text-link hover:underline disabled:opacity-40" onClick={forgotPassword} disabled={busy}>Forgot password</button>
              </div>
              <div className="relative">
                <Icon name="lock" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
                <input id="password" type={showPassword ? 'text' : 'password'} className="input !pl-11 !pr-12" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-mute hover:text-ink" onClick={() => setShowPassword(!showPassword)}><Icon name={showPassword ? 'eyeoff' : 'eye'} size={18} /></button>
              </div>
            </div>
            <button type="submit" className="btn w-full !py-3" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
          </form>

          <p className="mt-8 border-t border-rule pt-5 text-sm text-mute">Access is by invitation. Only verified, approved administrators can sign in.</p>
        </div>
      </section>
    </div>
  );
}