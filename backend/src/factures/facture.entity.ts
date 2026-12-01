import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import type { Statut } from './statut.js';

/**
 * Le schéma réel est créé par la migration (src/database/migrations) ;
 * cette classe décrit les mêmes colonnes pour les requêtes.
 * Dates en texte AAAA-MM-JJ, montants en centimes.
 */
@Entity('factures')
@Unique('uq_facture_numero_tiers', ['numero', 'tiers'])
@Index('idx_facture_date', ['dateFacture'])
export class Facture {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  numero: string;

  @Column({ type: 'varchar', length: 200 })
  tiers: string;

  @Column({ type: 'varchar', length: 10 })
  dateFacture: string;

  @Column({ type: 'integer' })
  montantHTCentimes: number;

  @Column({ type: 'real' })
  tauxTVA: number;

  @Column({ type: 'integer' })
  montantTTCCentimes: number;

  @Column({ type: 'varchar', length: 12, default: 'NON_DECLAREE' })
  statut: Statut;

  @Column({ type: 'varchar', length: 10, nullable: true })
  dateDeclaration: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
