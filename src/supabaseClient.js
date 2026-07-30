// src/supabaseClient.js
import { createClient } from '@supabase/supabase-js';

// Replace these with your actual Supabase Project URL and Anon Key
const SUPABASE_URL = 'https://gwqjyntehvhsyliddgtc.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_s2lBySm5b-8oYyWDXUeV4g_-YiJSynp';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);