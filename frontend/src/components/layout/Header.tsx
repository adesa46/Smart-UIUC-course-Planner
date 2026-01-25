import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores';
import { GraduationCap, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';

export function Header() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="w-full flex h-16 items-center justify-between px-8 lg:px-12">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-semibold text-lg">
          <GraduationCap className="h-6 w-6 text-illinois-orange" />
          <span>UIUC Course Planner</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {isAuthenticated ? (
            <>
              <Link
                to="/planner"
                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                My Planner
              </Link>
              <Link
                to="/account"
                className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                Account
              </Link>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">{user?.name || user?.email}</span>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <Link
              to="/login"
              className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            >
              Login
            </Link>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Menu className="h-6 w-6" />
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t bg-white px-4 py-4 space-y-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/planner"
                className="block text-sm font-medium text-gray-600"
                onClick={() => setMenuOpen(false)}
              >
                My Planner
              </Link>
              <Link
                to="/account"
                className="block text-sm font-medium text-gray-600"
                onClick={() => setMenuOpen(false)}
              >
                Account
              </Link>
              <button
                onClick={handleLogout}
                className="block text-sm text-gray-600"
              >
                Logout
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="block text-sm font-medium text-gray-600"
              onClick={() => setMenuOpen(false)}
            >
              Login
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
