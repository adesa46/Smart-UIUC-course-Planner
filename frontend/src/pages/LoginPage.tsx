import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, BookOpen, GraduationCap, UserCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../stores';

const errorMessage = (error: unknown) => {
  if (typeof error === 'object' && error && 'response' in error) {
    return (error as { response?: { data?: { error?: string } } }).response?.data?.error || 'Unable to sign in.';
  }
  return 'Unable to reach the server. Please try again.';
};

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, loginAsGuest, isLoading } = useAuthStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/planner';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      if (mode === 'login') await login({ email, password });
      else await register({ email, password, name: name.trim() || undefined });
      navigate(from, { replace: true });
    } catch (e) { setError(errorMessage(e)); }
  };

  const guest = async () => {
    setError('');
    try { await loginAsGuest(); navigate(from, { replace: true }); }
    catch (e) { setError(errorMessage(e)); }
  };

  return (
    <div className="min-h-screen bg-[#f5f3ef] grid lg:grid-cols-[1.05fr_.95fr]">
      <section className="hidden lg:flex relative overflow-hidden bg-illinois-blue text-white p-14 flex-col justify-between">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_20%,#E84A27_0,transparent_36%),radial-gradient(circle_at_80%_80%,#5f7da8_0,transparent_35%)]" />
        <Link to="/" className="relative flex items-center gap-3 font-semibold text-lg"><GraduationCap className="text-illinois-orange" /> Illinois Course Planner</Link>
        <div className="relative max-w-xl">
          <p className="text-orange-300 uppercase tracking-[.22em] text-xs font-bold mb-5">Build the semester you want</p>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight">Course planning that understands the details.</h1>
          <p className="mt-6 text-blue-100 text-lg leading-relaxed">Compare historical grades, instructor ratings, and real section times—then keep your entire academic roadmap in one place.</p>
        </div>
        <div className="relative flex gap-8 text-sm text-blue-100"><span className="flex gap-2"><BookOpen size={18} /> 389 courses</span><span>2,198 sections</span><span>22K GPA records</span></div>
      </section>

      <main className="flex items-center justify-center p-6 sm:p-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Link to="/" className="lg:hidden flex items-center gap-2 font-semibold mb-10"><GraduationCap className="text-illinois-orange" /> Illinois Course Planner</Link>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-illinois-orange mb-3">{mode === 'login' ? 'Welcome back' : 'Create your workspace'}</p>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-950">{mode === 'login' ? 'Sign in to your plan' : 'Start planning smarter'}</h2>
          <p className="text-slate-500 mt-2 mb-8">Your plans are securely saved and available across sessions.</p>

          {error && <div className="mb-5 flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18} className="shrink-0" />{error}</div>}
          <form onSubmit={submit} className="space-y-4">
            {mode === 'register' && <label className="block text-sm font-medium text-slate-700">Name <span className="text-slate-400">(optional)</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-illinois-orange focus:ring-4 focus:ring-orange-100" /></label>}
            <label className="block text-sm font-medium text-slate-700">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="netid@illinois.edu" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-illinois-orange focus:ring-4 focus:ring-orange-100" /></label>
            <label className="block text-sm font-medium text-slate-700">Password<input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 8 characters" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-illinois-orange focus:ring-4 focus:ring-orange-100" /></label>
            <button disabled={isLoading} className="w-full rounded-xl bg-illinois-orange px-4 py-3.5 font-semibold text-white shadow-lg shadow-orange-500/15 hover:bg-illinois-orange-dark disabled:opacity-60 flex items-center justify-center gap-2">{isLoading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={18} /></button>
          </form>
          <button onClick={guest} disabled={isLoading} className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"><UserCircle size={19} />Try as a guest</button>
          <p className="mt-6 text-center text-sm text-slate-500">{mode === 'login' ? 'New here?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="font-semibold text-illinois-orange hover:underline">{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        </motion.div>
      </main>
    </div>
  );
}
