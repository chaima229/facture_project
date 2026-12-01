import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { CreerFactures1796083200000 } from './database/migrations/1796083200000-creer-factures.js';
import { FacturesModule } from './factures/factures.module.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: (): TypeOrmModuleOptions => {
        // Fichier SQLite persistant (':memory:' réservé aux tests).
        const database = process.env.DATABASE_FILE ?? 'data/factures.sqlite';
        if (database !== ':memory:') {
          mkdirSync(dirname(database), { recursive: true });
        }
        return {
          type: 'better-sqlite3',
          database,
          autoLoadEntities: true,
          // Le schéma évolue par migrations ; synchronize pourrait supprimer des données.
          synchronize: false,
          migrations: [CreerFactures1796083200000],
          migrationsRun: true,
        };
      },
    }),
    FacturesModule,
  ],
})
export class AppModule {}
