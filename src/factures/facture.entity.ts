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

/** Une ligne de la facture, telle que stockée (prix en centimes). */
export interface LigneStockee {
  designation: string;
  quantite: number;
  prixUnitaireCentimes: number;
}

/**
 * Le schéma réel est créé par les migrations (src/database/migrations) ;
 * cette classe décrit les mêmes colonnes pour les requêtes.
 * Dates en texte AAAA-MM-JJ, montants en centimes.
 */
@Entity('factures')
@Unique('uq_facture_numero', ['numero'])
@Index('idx_facture_date', ['dateFacture'])
export class Facture {
  @PrimaryGeneratedColumn()
  id: number;

  /** Numéro séquentiel, affiché sur 6 chiffres (« 000004 »). */
  @Column({ type: 'integer' })
  numero: number;

  @Column({ type: 'varchar', length: 10 })
  dateFacture: string;

  @Column({ type: 'varchar', length: 200 })
  clientNom: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  clientIce: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  clientAdresse: string | null;

  @Column({ type: 'simple-json' })
  lignes: LigneStockee[];

  /** Somme des lignes (quantité × prix unitaire), en centimes. */
  @Column({ type: 'integer' })
  totalCentimes: number;

  @Column({ type: 'varchar', length: 50, default: 'Virement' })
  modeReglement: string;

  @Column({ type: 'varchar', length: 12, default: 'NON_DECLAREE' })
  statut: Statut;

  @Column({ type: 'varchar', length: 10, nullable: true })
  dateDeclaration: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
