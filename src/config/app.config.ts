import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl: {
    rejectUnauthorized: boolean;
  };
}

export interface AppConfig {
  port: number;
  environment: string;
  database: DatabaseConfig;
}

export default registerAs(
  'app',
  (): AppConfig => ({
    port: parseInt(process.env['PORT'] || '3000', 10),
    environment: process.env['ENVIRONMENT'] || 'development',
    database: {
      host: process.env['DB_HOST'] || 'localhost',
      port: parseInt(process.env['DB_PORT'] || '5432', 10),
      username: process.env['DB_USERNAME'] || 'postgres',
      password: process.env['DB_PASSWORD'] || '',
      database: process.env['DB_NAME'] || 'upload_pdfs',
      ssl: {
        rejectUnauthorized: process.env['ENVIRONMENT'] === 'production',
      },
    },
  }),
);
