// Centralized environment variable access. Throws clearly at import time
// when something required is missing — prevents the app from limping along
// with undefined values.

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.length === 0) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Set it in .env.local (dev) or in your Vercel project settings (prod).`,
    );
  }
  return value;
}

export const env = {
  SUPABASE_URL: required("NEXT_PUBLIC_SUPABASE_URL"),
  SUPABASE_ANON_KEY: required("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
} as const;

// Convenience: the host portion of the Supabase URL, used in CSP.
export const SUPABASE_HOST = (() => {
  try {
    return new URL(env.SUPABASE_URL).host;
  } catch {
    throw new Error(`NEXT_PUBLIC_SUPABASE_URL is not a valid URL: ${env.SUPABASE_URL}`);
  }
})();
