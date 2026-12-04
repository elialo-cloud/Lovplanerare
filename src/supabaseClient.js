import { createClient } from '@supabase/supabase-js'

// These are intentionally public browser credentials. Access to saved plans
// is protected by Supabase Auth and Row Level Security in supabase/schema.sql.
const supabaseUrl = 'https://abyfqaoufmvkadgloiyc.supabase.co'
const supabasePublishableKey = 'sb_publishable_K4M7h_7U5wLxw-3X9nWrvA_XQG1d4Mf'

export const supabase = createClient(supabaseUrl, supabasePublishableKey)
