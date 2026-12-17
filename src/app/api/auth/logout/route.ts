import { requireUser } from '@/lib/auth';
import { handle } from '@/lib/errors';

export const POST = handle(async () => {
  const { supabase } = await requireUser();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  return new Response(null, { status: 204 });
});
