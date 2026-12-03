import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  FileCheck,
  GraduationCap,
  ShieldCheck,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SetupBanner from '../components/SetupBanner';

const CURRENT_YEAR = new Date().getFullYear();

export default function HomePage() {
  const { user, profile, loading } = useAuth();

  if (!loading && user && profile) {
    return <Navigate to={`/${profile.role}/dashboard`} replace />;
  }

  return (
    <div className="home-page">
      <SetupBanner />

      <header className="home-navbar">
        <div className="container nav-inner">
          <div className="brand-lockup">
            <div className="brand-icon">
              <GraduationCap size={24} />
            </div>
            <div>
              <span className="brand-name">College Notes Portal</span>
              <span className="brand-tag">Academic Resource Hub</span>
            </div>
          </div>

          <div className="nav-actions">
            <Link to="/login/student" className="btn btn-ghost btn-sm">
              Student Login
            </Link>
            <Link to="/login/teacher" className="btn btn-primary btn-sm">
              Teacher Login
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="container hero-content">
            <div className="hero-badge">
              <ShieldCheck size={16} />
              <span>Role-Based Academic Notes Management</span>
            </div>
            <h1 className="hero-title">College Notes Portal</h1>
            <p className="hero-subtitle">
              A centralized platform for faculty to publish lecture notes, study
              guides, and handouts—and for students to search, preview, and
              download course materials anytime.
            </p>

            <div className="portal-cards-grid">
              <Link to="/login/teacher" className="portal-card teacher-card">
                <div className="portal-card-icon">
                  <UploadCloud size={32} />
                </div>
                <div className="portal-card-body">
                  <h2>Teacher Login</h2>
                  <p>
                    Upload PDF, DOC, DOCX, and TXT lecture notes, organize by
                    subject and semester, and manage published materials.
                  </p>
                </div>
                <div className="portal-card-cta">
                  <span>Enter Teacher Portal</span>
                  <ArrowRight size={18} />
                </div>
              </Link>

              <Link to="/login/student" className="portal-card student-card">
                <div className="portal-card-icon">
                  <BookOpen size={32} />
                </div>
                <div className="portal-card-body">
                  <h2>Student Login</h2>
                  <p>
                    Search available notes, filter by subject and semester,
                    preview PDFs inline, and download study documents.
                  </p>
                </div>
                <div className="portal-card-cta">
                  <span>Enter Student Portal</span>
                  <ArrowRight size={18} />
                </div>
              </Link>
            </div>
          </div>
        </section>

        <section className="features-section">
          <div className="container">
            <div className="features-grid">
              <div className="feature-item">
                <div className="feature-icon">
                  <ShieldCheck size={22} />
                </div>
                <h3>Role-Separated Security</h3>
                <p>
                  Enforced Supabase Row Level Security ensures only teachers can
                  upload or remove notes while students have read-only access.
                </p>
              </div>
              <div className="feature-item">
                <div className="feature-icon">
                  <FileCheck size={22} />
                </div>
                <h3>Multi-Format & PDF Preview</h3>
                <p>
                  Supports PDF, DOC, DOCX, and TXT files with instant in-browser
                  PDF &amp; text previews and one-click downloads.
                </p>
              </div>
              <div className="feature-item">
                <div className="feature-icon">
                  <Users size={22} />
                </div>
                <h3>Organized by Semester</h3>
                <p>
                  Students can quickly locate notes by keyword, subject name, or
                  semester without digging through cluttered folders.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="container">
          <p>
            &copy; {CURRENT_YEAR} College Notes Portal &middot; Built
            with React, Vite &amp; Supabase
          </p>
        </div>
      </footer>
    </div>
  );
}
