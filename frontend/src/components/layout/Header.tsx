import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores';
import { ArrowRight, BookOpen, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

export function Header() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navClass = (path: string) => `rounded-full px-4 py-2 text-sm font-semibold transition-all ${
    location.pathname.startsWith(path)
      ? 'bg-slate-950 text-white shadow-sm'
      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-950'
  }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link to="/" className="group flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-illinois-blue text-white shadow-lg shadow-blue-950/15 transition-transform group-hover:-rotate-3 group-hover:scale-105">
            <BookOpen className="h-5 w-5" strokeWidth={2.4} />
          </span>
          <span className="leading-none">
            <span className="block text-[15px] font-extrabold tracking-tight text-slate-950">Illinois</span>
            <span className="mt-1 block text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Course Planner</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {isAuthenticated && <>
            <Link to="/planner" className={navClass('/planner')}>Planner</Link>
            <Link to="/account" className={navClass('/account')}>My account</Link>
          </>}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? <>
            <div className="hidden text-right lg:block">
              <p className="max-w-40 truncate text-xs font-bold text-slate-800">{user?.name || 'Illinois student'}</p>
              <p className="max-w-40 truncate text-[10px] text-slate-400">{user?.email}</p>
            </div>
            <button onClick={handleLogout} title="Log out" className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 text-slate-400 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"><LogOut className="h-4 w-4" /></button>
          </> : <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-illinois-orange px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-illinois-orange-dark">Start planning <ArrowRight className="h-4 w-4" /></Link>}
        </div>

        <button aria-label="Toggle navigation" className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 md:hidden" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>

      {menuOpen && <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-xl md:hidden">
        <div className="mx-auto flex max-w-lg flex-col gap-2">
          {isAuthenticated ? <>
            <Link to="/planner" className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold" onClick={() => setMenuOpen(false)}>Planner</Link>
            <Link to="/account" className="rounded-xl px-4 py-3 text-sm font-bold" onClick={() => setMenuOpen(false)}>My account</Link>
            <button onClick={handleLogout} className="rounded-xl px-4 py-3 text-left text-sm font-bold text-red-600">Log out</button>
          </> : <Link to="/login" className="rounded-xl bg-illinois-orange px-4 py-3 text-center text-sm font-bold text-white">Start planning</Link>}
        </div>
      </div>}
    </header>
  );
}
