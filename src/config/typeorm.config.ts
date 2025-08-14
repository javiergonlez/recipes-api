//---------------------------------------------------------------------------------------------------------------------

import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';

//---------------------------------------------------------------------------------------------------------------------

const getTypeOrmConfig = (
  configService: ConfigService,
): TypeOrmModuleOptions => {
  const dbHost: string = configService.getOrThrow<string>('DB_HOST');
  const dbPort: number = configService.getOrThrow<number>('DB_PORT');
  const dbUsername: string = configService.getOrThrow<string>('DB_USERNAME');
  const dbPassword: string = configService.getOrThrow<string>('DB_PASSWORD');
  const dbName: string = configService.getOrThrow<string>('DB_NAME');
  const environment: string = configService.getOrThrow<string>('ENVIRONMENT');

  return {
    type: 'postgres',
    host: dbHost,
    port: dbPort,
    username: dbUsername,
    password: dbPassword,
    database: dbName,
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    synchronize: environment !== 'production',
    ssl: true,
  };
};

export { getTypeOrmConfig };
