import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';

/** Configuration commune à l'application et aux tests e2e. */
export function configurerApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
