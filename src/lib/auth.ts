import { unauthorized } from './errors';
import { createSupabaseServerClient, type Supabase } from './supabase';

export type CurrentUser = { id: string; email: string };

export async function requireUser(): Promise<{ supabase: Supabase; user: CurrentUser }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw unauthorized();
  return { supabase, user: { id: data.user.id, email: data.user.email ?? '' } };
}
