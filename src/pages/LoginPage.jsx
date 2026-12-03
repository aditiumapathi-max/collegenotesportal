import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Lock,
  Mail,
  UploadCloud,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SetupBanner from '../components/SetupBanner';

export default function LoginPage({ role }) {
  const isTeacher = role === 'teacher';
  const { user, profile, signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (user && profile) {
    return <Navigate to={`/${profile.role}/dashboard`} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const loggedInProfile = await signIn({
          identifier,
          password,
          expectedRole: role,
        });
        navigate(`/${loggedInProfile.role}/dashboard`, { replace: true });
      } else {
        if (username.trim().length < 3) {
          throw new Error('Username must be at least 3 characters.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }

        const data = await signUp({
          fullName,
          username,
          email,
          password,
          role,
        });

        if (data?.session) {
          navigate(`/${role}/dashboard`, { replace: true });
        } else {
          setSuccess(
            'Account created! Please check your email to confirm your address, then sign in.'
          );
          setMode('signin');
          setIdentifier(username.trim());
          setPassword('');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <SetupBanner />

      <div className="auth-container">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          <span>Back to College Notes Portal</span>
        </Link>

        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon">
              {isTeacher ? <UploadCloud size={28} /> : <BookOpen size={28} />}
            </div>
            <h1>{isTeacher ? 'Teacher Login' : 'Student Login'}</h1>
            <p className="muted-text">
              {isTeacher
                ? 'Sign in to upload and manage course notes.'
                : 'Sign in to search, preview, and download course notes.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              className={`auth-tab ${mode === 'signin' ? 'active' : ''}`}
              onClick={() => {
                setMode('signin');
                setError('');
                setSuccess('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => {
                setMode('signup');
                setError('');
                setSuccess('');
              }}
            >
              Create Account
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'signin' ? (
              <>
                <div className="form-group">
                  <label htmlFor="identifier">Username or Email</label>
                  <div className="input-with-icon">
                    <User size={18} />
                    <input
                      id="identifier"
                      type="text"
                      required
                      placeholder={
                        isTeacher
                          ? 'e.g. prof_sharma or teacher@college.edu'
                          : 'e.g. rahul_24 or student@college.edu'
                      }
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <div className="input-with-icon">
                    <Lock size={18} />
                    <input
                      id="password"
                      type="password"
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="fullName">Full Name</label>
                  <div className="input-with-icon">
                    <GraduationCap size={18} />
                    <input
                      id="fullName"
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="username">Username</label>
                  <div className="input-with-icon">
                    <User size={18} />
                    <input
                      id="username"
                      type="text"
                      required
                      placeholder="Choose a unique username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email Address</label>
                  <div className="input-with-icon">
                    <Mail size={18} />
                    <input
                      id="email"
                      type="email"
                      required
                      placeholder="name@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="signupPassword">Password</label>
                  <div className="input-with-icon">
                    <Lock size={18} />
                    <input
                      id="signupPassword"
                      type="password"
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                ? `Sign In as ${isTeacher ? 'Teacher' : 'Student'}`
                : `Create ${isTeacher ? 'Teacher' : 'Student'} Account`}
            </button>
          </form>

          <div className="auth-switch">
            <span>
              {isTeacher ? 'Are you a student?' : 'Are you a teacher?'}
            </span>{' '}
            <Link to={isTeacher ? '/login/student' : '/login/teacher'}>
              Go to {isTeacher ? 'Student Login' : 'Teacher Login'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
