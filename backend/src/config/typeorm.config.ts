import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export function buildTypeOrmOptions(
  configService: ConfigService,
): TypeOrmModuleOptions {
  const databaseUrl = configService.get<string>('DATABASE_URL');

  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not set. Create a .env file with your PostgreSQL connection string.',
    );
  }

  return {
    type: 'postgres',
    url: databaseUrl,
    autoLoadEntities: true,
    // Never enable in production: it can alter or delete data.
    synchronize: configService.get<string>('DB_SYNCHRONIZE') === 'true',
    // DB_SSL=false for PostgreSQL on the same server; true for a remote database.
    ssl:
      configService.get<string>('DB_SSL') === 'true'
        ? {
            rejectUnauthorized:
              configService.get<string>('DB_SSL_REJECT_UNAUTHORIZED') !== 'false',
          }
        : false,
  };
}
