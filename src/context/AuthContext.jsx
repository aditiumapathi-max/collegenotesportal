import { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  async function loadProfile(userId, throwOnError = false) {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('Error loading profile:', error.message);
      setProfile(null);
      if (throwOnError) {
        throw new Error(`Profile lookup failed: ${error.message}`);
      }
      return null;
    }

    setProfile(data);
    return data;
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      if (currentSession?.user) {
        await loadProfile(currentSession.user.id);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      if (newSession?.user) {
        await loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn({ identifier, password, expectedRole }) {
    if (!supabase) {
      throw new Error('Supabase credentials are not configured yet.');
    }

    const trimmed = identifier.trim();
    let email = trimmed;

    // Support login by username or email
    if (!trimmed.includes('@')) {
      const { data: resolvedEmail, error: rpcError } = await supabase.rpc(
        'get_email_by_username',
        { p_username: trimmed }
      );

      if (rpcError) throw rpcError;
      if (!resolvedEmail) {
        throw new Error('No account found with that username.');
      }
      email = resolvedEmail;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    const loadedProfile = await loadProfile(data.user.id, true);
    if (!loadedProfile) {
      await supabase.auth.signOut();
      throw new Error('User profile not found for this account ID. Please run the profiles backfill SQL.');
    }

    if (expectedRole && loadedProfile.role !== expectedRole) {
      await supabase.auth.signOut();
      const portalLabel =
        loadedProfile.role === 'teacher' ? 'Teacher Login' : 'Student Login';
      throw new Error(
        `This account is registered as a ${loadedProfile.role}. Please use the ${portalLabel} portal.`
      );
    }

    return loadedProfile;
  }

  async function signUp({ fullName, username, email, password, role }) {
    if (!supabase) {
      throw new Error('Supabase credentials are not configured yet.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          username: username.trim(),
          role,
        },
      },
    });

    if (error) throw error;
    return data;
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
