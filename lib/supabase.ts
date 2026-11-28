import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'

if (supabaseUrl.includes('placeholder') && typeof window !== 'undefined') {
  console.warn("Supabase URL is missing or set to placeholder. Check your .env.local file.")
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
