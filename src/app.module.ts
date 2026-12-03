import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { fichierBase } from './config.js';
import { CreerFactures1796083200000 } from './database/migrations/1796083200000-creer-factures.js';
import { GenerateurFactures1796169600000 } from './database/migrations/1796169600000-generateur-factures.js';
import { FacturesModule } from './factures/factures.module.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: (): TypeOrmModuleOptions => {
        // Fichier SQLite persistant (':memory:' réservé aux tests).
        const database = fichierBase();
        if (database !== ':memory:') {
          mkdirSync(dirname(database), { recursive: true });
        }
        return {
          type: 'better-sqlite3',
          database,
          autoLoadEntities: true,
          // Le schéma évolue par migrations ; synchronize pourrait supprimer des données.
          synchronize: false,
          migrations: [
            CreerFactures1796083200000,
            GenerateurFactures1796169600000,
          ],
          migrationsRun: true,
        };
      },
    }),
    FacturesModule,
  ],
})
export class AppModule {}
