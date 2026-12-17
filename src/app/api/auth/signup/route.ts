import { emailTaken, handle, validationError } from '@/lib/errors';
import { createSupabaseServerClient } from '@/lib/supabase';
import { readJson, validateSignup } from '@/lib/validation';

export const POST = handle(async (req: Request) => {
  const { email, password } = validateSignup(await readJson(req));
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) {
      throw emailTaken();
    }
    if (error.code === 'weak_password') throw validationError({ password: error.message });
    throw error;
  }
  if (!data.user || !data.session) {
    throw new Error('Signup returned no session. Turn off "Confirm email" in Supabase Auth.');
  }

  return Response.json({ id: data.user.id, email: data.user.email ?? email }, { status: 201 });
});
