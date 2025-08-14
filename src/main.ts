//---------------------------------------------------------------------------------------------------------------------

import { NestFactory } from '@nestjs/core';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

//---------------------------------------------------------------------------------------------------------------------

async function bootstrap(): Promise<void> {
  const app: INestApplication = await NestFactory.create(AppModule);

  const configService: ConfigService = app.get(ConfigService);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: configService.get('FRONTEND_URL') as string,
    credentials: true,
  });

  const port: number = (configService.get('PORT') as number) || 3000;
  await app.listen(port);
}
void bootstrap();
