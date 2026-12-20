import { handle, validationError } from '@/lib/errors';
import { requireUser } from '@/lib/auth';
import { readJson, validateNewPassword } from '@/lib/validation';

// Sets a new password for the signed-in user. The reset email link signs them
// in first (see /auth/callback), so this works only after following that link.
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
