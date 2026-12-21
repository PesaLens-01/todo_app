import { handle, validationError } from '@/lib/errors';
import { requireUser } from '@/lib/auth';
import { readJson, validateNewPassword } from '@/lib/validation';

// Needs the session that /auth/callback creates from the reset email link.
export const POST = handle(async (req: Request) => {
  const { supabase } = await requireUser();
  const { password } = validateNewPassword(await readJson(req));

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === 'weak_password') throw validationError({ password: error.message });
    if (error.code === 'same_password') {
      throw validationError({ password: 'Choose a password you have not used before.' });
    }
    throw error;
  }

  return new Response(null, { status: 204 });
});
