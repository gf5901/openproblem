import { createClient } from '@supabase/supabase-js'

// Publishable key: safe in browser code. Never put the secret key here.
export const supabase = createClient(
  'https://rurbxwljybceabhdobkv.supabase.co',
  'sb_publishable_2njiSAI0C6jOJ9XhKP3V8w_9s67O7d2',
)
