import { ConfigService } from '@nestjs/config';

export function getJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (!secret || secret.length < 32 || secret.startsWith('change-me')) {
    throw new Error(
      'JWT_SECRET must be a random string of at least 32 characters (openssl rand -hex 32).',
    );
  }
  return secret;
}
