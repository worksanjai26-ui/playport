/** Turn raw Supabase Auth errors into a message that says what to do next. */
export function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "Email or password is wrong. Check for typos (and Caps Lock), or use “Forgot password?” to reset it.";
  if (m.includes("email not confirmed"))
    return "Your email isn’t verified yet. Open the link we emailed you, then sign in again. Check spam if you can’t find it.";
  if (m.includes("already registered") || m.includes("already exists"))
    return "An account with this email already exists. Sign in instead, or reset your password if you forgot it.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many tries in a short time. Wait a minute, then try again.";
  if (m.includes("password") && m.includes("weak"))
    return "That password is too easy to guess. Make it longer, or mix letters, numbers and a symbol.";
  if (m.includes("network") || m.includes("fetch"))
    return "Couldn’t reach PlayPort. Check your internet connection and try again.";
  return `${message}. Try again, or contact support if it keeps happening.`;
}

export const AUTH_NOT_CONFIGURED =
  "Sign-in isn’t set up on this build yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the dev server.";
