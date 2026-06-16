import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl) throw new Error('Missing env var: SUPABASE_URL');
if (!supabaseAnonKey) throw new Error('Missing env var: SUPABASE_ANON_KEY');
if (!supabaseServiceRoleKey) throw new Error('Missing env var: SUPABASE_SERVICE_ROLE_KEY');

// Trusted server client — bypasses RLS, used for all backend data queries
export const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

// Anon client — used only to verify user JWTs (signIn / getUser)
export const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
