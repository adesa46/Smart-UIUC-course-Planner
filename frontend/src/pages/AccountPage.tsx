import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, CalendarDays, Check, Plus, Save, Trash2, UserRound } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { useAuthStore, usePlanStore } from '../stores';

export default function AccountPage() {
  const { user, updateProfile } = useAuthStore();
  const { plans, loadPlans, deletePlan, isLoading } = usePlanStore();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [major, setMajor] = useState(user?.major || '');
  const [startYear, setStartYear] = useState(user?.start_year || new Date().getFullYear());
  const [startTerm, setStartTerm] = useState(user?.start_term || 'fall');

  useEffect(() => { void loadPlans(); }, [loadPlans]);

  const handleDeletePlan = async (id: number, event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (confirm('Delete this plan and all of its semesters?')) await deletePlan(id);
  };

  const saveProfile = async () => {
    setSaving(true);
    await updateProfile({ name, major, start_year: startYear, start_term: startTerm });
    setSaving(false);
    setEditing(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };

  const totalCredits = plans.reduce((sum, plan) => sum + plan.total_credits, 0);

  return <div className="min-h-screen bg-[#f4f3ef]">
    <Header />
    <main id="main-content" tabIndex={-1} className="site-container py-8 sm:py-12">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-[10px] font-black uppercase tracking-[.2em] text-illinois-orange">Student workspace</p><h1 className="mt-2 text-4xl font-black tracking-[-.05em] text-slate-950">My account</h1></div>
        {saved && <span role="status" aria-live="polite" className="flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-700"><Check aria-hidden="true" className="h-4 w-4" /> Profile saved</span>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <aside className="overflow-hidden rounded-[28px] bg-illinois-blue text-white shadow-xl shadow-blue-950/10">
          <div className="relative p-7">
            <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-illinois-orange/30 blur-3xl" />
            <div className="relative grid h-14 w-14 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15"><UserRound className="h-6 w-6" /></div>
            <h2 className="relative mt-5 text-xl font-black tracking-tight">{user?.name || 'Illinois student'}</h2>
            <p className="relative mt-1 truncate text-xs text-blue-100/60">{user?.email}</p>
            <div className="relative mt-7 grid grid-cols-2 gap-2"><div className="rounded-2xl bg-white/[.08] p-3"><p className="text-2xl font-black">{plans.length}</p><p className="text-[9px] font-bold uppercase tracking-wider text-blue-100/50">Plans</p></div><div className="rounded-2xl bg-white/[.08] p-3"><p className="text-2xl font-black">{totalCredits}</p><p className="text-[9px] font-bold uppercase tracking-wider text-blue-100/50">Hours mapped</p></div></div>
          </div>
          <div className="border-t border-white/10 bg-black/10 p-6">
            {!editing ? <>
              <div className="space-y-4 text-sm"><div><p className="text-[9px] font-bold uppercase tracking-wider text-blue-100/45">Major</p><p className="mt-1 font-bold">{user?.major || 'Not set'}</p></div><div><p className="text-[9px] font-bold uppercase tracking-wider text-blue-100/45">Starting term</p><p className="mt-1 font-bold">{user?.start_term && user?.start_year ? `${user.start_term[0].toUpperCase()}${user.start_term.slice(1)} ${user.start_year}` : 'Not set'}</p></div></div>
              <button onClick={() => setEditing(true)} className="mt-6 w-full rounded-xl bg-white px-4 py-3 text-xs font-black text-illinois-blue transition hover:-translate-y-0.5">Edit profile</button>
            </> : <div className="space-y-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-100/60">Name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-semibold text-white outline-none placeholder:text-white/30 focus:border-orange-400" /></label>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-100/60">Major<input value={major} onChange={(e) => setMajor(e.target.value)} placeholder="Computer Science" className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-semibold text-white outline-none placeholder:text-white/30 focus:border-orange-400" /></label>
              <div className="grid grid-cols-2 gap-2"><label className="block text-[10px] font-bold uppercase tracking-wider text-blue-100/60">Term<select value={startTerm} onChange={(e) => setStartTerm(e.target.value)} className="mt-1.5 w-full rounded-xl border border-white/15 bg-illinois-blue px-3 py-2.5 text-sm font-semibold text-white outline-none"><option value="fall">Fall</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="winter">Winter</option></select></label><label className="block text-[10px] font-bold uppercase tracking-wider text-blue-100/60">Year<input type="number" value={startYear} onChange={(e) => setStartYear(Number(e.target.value))} className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-semibold text-white outline-none" /></label></div>
              <div className="flex gap-2 pt-2"><button onClick={() => setEditing(false)} className="flex-1 rounded-xl border border-white/15 px-3 py-2.5 text-xs font-bold">Cancel</button><button onClick={saveProfile} disabled={saving} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-illinois-orange px-3 py-2.5 text-xs font-black disabled:opacity-50"><Save className="h-3.5 w-3.5" />{saving ? 'Saving…' : 'Save'}</button></div>
            </div>}
          </div>
        </aside>

        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center justify-between gap-4"><div><p className="text-[10px] font-black uppercase tracking-[.17em] text-slate-400">Academic roadmaps</p><h2 className="mt-1 text-2xl font-black tracking-tight">My plans</h2></div><Link to="/planner?new=1" className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2.5 text-xs font-black text-white transition hover:bg-illinois-orange"><Plus className="h-4 w-4" /> New plan</Link></div>

          {isLoading ? (
            <div aria-label="Loading plans" className="mt-8 grid gap-3 sm:grid-cols-2">{[1,2,3,4].map(item => <div key={item} className="h-40 animate-pulse rounded-2xl bg-slate-100" />)}</div>
          ) : plans.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center"><CalendarDays aria-hidden="true" className="mx-auto h-9 w-9 text-slate-500" /><h3 className="mt-4 font-black">No plans yet</h3><p className="mt-1 text-sm text-slate-500">Create your first roadmap to begin.</p></div>
          ) : (
            <div className="mt-7 grid gap-3 sm:grid-cols-2">{plans.map((plan, index) => (
              <article key={plan.id} className="group relative overflow-hidden rounded-[22px] border border-slate-200 bg-[#fafafa] p-5 transition hover:-translate-y-1 hover:border-slate-300 hover:bg-white hover:shadow-xl hover:shadow-slate-950/8">
                <div aria-hidden="true" className={`mb-8 grid h-10 w-10 place-items-center rounded-xl ${index % 3 === 0 ? 'bg-orange-100 text-illinois-orange' : index % 3 === 1 ? 'bg-blue-100 text-illinois-blue' : 'bg-emerald-100 text-emerald-700'}`}><BookOpen className="h-4 w-4" /></div>
                <h3 className="pr-8 text-lg font-black tracking-tight text-slate-950"><Link to={`/planner/${plan.id}`} className="after:absolute after:inset-0">{plan.name}</Link></h3>
                <p className="mt-1 text-xs font-medium text-slate-500">{plan.semester_count} semesters · {plan.total_credits} credit hours</p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3"><span className="text-[10px] font-bold text-slate-500">Created {new Date(plan.created_at).toLocaleDateString()}</span><div className="relative z-10 flex items-center gap-1"><button onClick={(event) => handleDeletePlan(plan.id, event)} className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${plan.name}`}><Trash2 aria-hidden="true" className="h-4 w-4" /></button><span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition group-hover:bg-slate-950 group-hover:text-white"><ArrowUpRight className="h-4 w-4" /></span></div></div>
              </article>
            ))}</div>
          )}
        </section>
      </div>
    </main>
  </div>;
}
