import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase';

// The link in the reset email lands here with a one-time code. We trade it for
// a session, then send the person on to choose a new password.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  // Only ever redirect to our own reset page.
  const next = url.searchParams.get('next') === '/reset-password' ? '/reset-password' : '/lists';

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }

  return NextResponse.redirect(new URL('/forgot-password?error=expired', url.origin));
}
