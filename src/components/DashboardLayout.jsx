import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  LogOut,
  Menu,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({
  title,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  children,
}) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isTeacher = profile?.role === 'teacher';

  async function handleLogout() {
    await signOut();
    navigate('/');
  }

  function handleSelectTab(key) {
    onTabChange(key);
    setSidebarOpen(false);
  }

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-lockup">
            <div className="brand-icon">
              <GraduationCap size={22} />
            </div>
            <div>
              <span className="brand-name">College Notes</span>
              <span className="brand-tag">
                {isTeacher ? 'Teacher Portal' : 'Student Portal'}
              </span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Portal Navigation">
          {navItems.map((item) => {
            const Icon = item.icon || BookOpen;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className={`sidebar-link ${active ? 'active' : ''}`}
                onClick={() => handleSelectTab(item.key)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">
              <UserCheck size={18} />
            </div>
            <div className="user-meta">
              <p className="user-name">{profile?.full_name || profile?.username}</p>
              <p className="user-role">
                @{profile?.username} &middot; {profile?.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-block"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>
            <div>
              <h1 className="topbar-title">{title}</h1>
              {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
            </div>
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
