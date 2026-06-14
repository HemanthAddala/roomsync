import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Supabase OAuth callback handler.
 * Exchanges the one-time code for a session and redirects to the app.
 *
 * Supabase redirects here after Google OAuth with:
 * ?code=<PKCE_CODE>&next=/dashboard
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.session) {
      const forwardedHost = request.headers.get('x-forwarded-host');
      const isLocalEnv = process.env.NODE_ENV === 'development';

      let redirectUrl: string;
      if (isLocalEnv) {
        redirectUrl = `${origin}${next}`;
      } else if (forwardedHost) {
        redirectUrl = `https://${forwardedHost}${next}`;
      } else {
        redirectUrl = `${origin}${next}`;
      }

      return NextResponse.redirect(redirectUrl);
    }

    // Log auth error during development
    if (error) {
      console.error('[auth/callback] exchangeCodeForSession error:', error.message);
    }
  }

  // Redirect to home with error param if something went wrong
  const errorUrl = new URL('/', origin);
  errorUrl.searchParams.set('auth_error', 'true');
  return NextResponse.redirect(errorUrl.toString());
}
