export function tokenConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 characters. Set it in server/.env.');
  }

  const value = process.env.JWT_EXPIRES_IN ?? '3600';
  const match = /^(\d+)([smhd]?)$/.exec(value);
  const units = { '': 1, s: 1, m: 60, h: 3600, d: 86400 };
  const expiresIn = match && Number(match[1]) * units[match[2]];
  if (!Number.isSafeInteger(expiresIn) || expiresIn < 1) {
    throw new Error('JWT_EXPIRES_IN must be a positive duration such as 3600 or 1h.');
  }
  return { secret, expiresIn };
}
