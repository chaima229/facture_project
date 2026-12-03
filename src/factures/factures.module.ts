import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmetteurService } from './emetteur.service.js';
import { Facture } from './facture.entity.js';
import { FacturesController } from './factures.controller.js';
import { FacturesService } from './factures.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Facture])],
  controllers: [FacturesController],
  providers: [FacturesService, EmetteurService],
})
export class FacturesModule {}
