import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configurerApp } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configurerApp(app);

  // Application monolithique : le même processus sert l'API (/api) et l'interface React
  // compilée (dist/client, produite par `npm run build`). En développement, l'interface
  // est servie par Vite (npm run dev) et ce dossier n'existe pas forcément.
  const interfaceCompilee = join(import.meta.dirname, 'client');
  if (existsSync(interfaceCompilee)) {
    app.useStaticAssets(interfaceCompilee);
  }

  // Pas d'authentification pour l'instant : l'application n'écoute que sur la machine locale.
  await app.listen(process.env.PORT ?? 3000, process.env.HOST ?? '127.0.0.1');
}
await bootstrap();
