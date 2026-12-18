import { handle, invalidCredentials } from '@/lib/errors';
import { createSupabaseServerClient } from '@/lib/supabase';
import { readJson, validateLogin } from '@/lib/validation';

export const POST = handle(async (req: Request) => {
  const { email, password } = validateLogin(await readJson(req));
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status && error.status >= 500) throw error;
    throw invalidCredentials();
  }

  return Response.json({ id: data.user.id, email: data.user.email ?? email });
});
