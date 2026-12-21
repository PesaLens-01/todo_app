import { handle } from '@/lib/errors';
import { createSupabaseServerClient } from '@/lib/supabase';
import { readJson, validateForgotPassword } from '@/lib/validation';

// Always answers 204, so this can't be used to find out which emails have accounts.
export const POST = handle(async (req: Request) => {
  const { email } = validateForgotPassword(await readJson(req));
  const supabase = await createSupabaseServerClient();
  const origin = new URL(req.url).origin;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  if (error && error.status && error.status >= 500) throw error;

  return new Response(null, { status: 204 });
});
