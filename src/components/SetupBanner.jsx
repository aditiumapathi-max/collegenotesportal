import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export default function SetupBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="setup-banner" role="alert">
      <AlertTriangle size={18} />
      <span>
        <strong>Supabase not connected yet:</strong> Add{' '}
        <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
        <code>.env.local</code> and run <code>supabase/schema.sql</code> to enable
        login, uploads, and downloads.
      </span>
    </div>
  );
}
