import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { useAuthStore, usePlanStore } from '../stores';
import { Plus, Calendar, Trash2, ExternalLink } from 'lucide-react';

export default function AccountPage() {
  const { user } = useAuthStore();
  const { plans, loadPlans, deletePlan, isLoading } = usePlanStore();

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const handleDeletePlan = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this plan?')) {
      await deletePlan(id);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="container mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">My Account</h1>

        {/* User Profile Section */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Name</p>
              <p className="font-medium">{user?.name || 'Not set'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-medium">{user?.email}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Major</p>
              <p className="font-medium">{user?.major || 'Not set'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Started</p>
              <p className="font-medium">
                {user?.start_term && user?.start_year
                  ? `${user.start_term.charAt(0).toUpperCase() + user.start_term.slice(1)} ${user.start_year}`
                  : 'Not set'}
              </p>
            </div>
          </div>
        </section>

        {/* Plans Section */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">My Plans</h2>
            <Link
              to="/planner?new=1"
              className="inline-flex items-center gap-2 bg-illinois-orange text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-illinois-orange-dark transition-colors"
            >
              <Plus className="h-4 w-4" />
              New Plan
            </Link>
          </div>

          {isLoading ? (
            <div className="text-center py-8 text-gray-500">Loading plans...</div>
          ) : plans.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 mb-4">You haven't created any plans yet</p>
              <Link
                to="/planner"
                className="inline-flex items-center gap-2 text-illinois-orange hover:text-illinois-orange-dark font-medium"
              >
                <Plus className="h-4 w-4" />
                Create your first plan
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {plans.map((plan) => (
                <Link
                  key={plan.id}
                  to={`/planner/${plan.id}`}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-illinois-orange/50 hover:bg-illinois-orange/5 transition-colors group"
                >
                  <div>
                    <h3 className="font-medium text-gray-900 group-hover:text-illinois-orange">
                      {plan.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {plan.semester_count} semesters &middot; {plan.total_credits} credits
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Created {new Date(plan.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleDeletePlan(plan.id, e)}
                      className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                      title="Delete plan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-illinois-orange" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
