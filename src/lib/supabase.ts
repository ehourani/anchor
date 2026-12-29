import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { captureAuthRedirect } from './authRedirect'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and fill in your Supabase project values.',
  )
}

// Read what an auth email link brought back before the client consumes it.
captureAuthRedirect()

// The anon key is safe to ship — every table is guarded by Row-Level Security.
// Authorization happens in Postgres via auth.uid(); the client only ever sees its own rows.
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
