/** In a browser the refresh token is an httpOnly cookie: no script can read it, not even this one, and the browser sends it. */
export const client = 'web' as const;

export async function keepRefreshToken(_token: string | null): Promise<void> {}

export async function sent(): Promise<{ refreshToken?: string }> {
  return {};
}
