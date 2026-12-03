import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreerFactures1796083200000 implements MigrationInterface {
  name = 'CreerFactures1796083200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // COLLATE NOCASE : « Facture 12 » et « facture 12 » sont le même numéro.
    await queryRunner.query(`
      CREATE TABLE "factures" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "numero" varchar(100) NOT NULL COLLATE NOCASE,
        "tiers" varchar(200) NOT NULL COLLATE NOCASE,
        "dateFacture" varchar(10) NOT NULL,
        "montantHTCentimes" integer NOT NULL,
        "tauxTVA" real NOT NULL,
        "montantTTCCentimes" integer NOT NULL,
        "statut" varchar(12) NOT NULL DEFAULT ('NON_DECLAREE'),
        "dateDeclaration" varchar(10),
        "notes" text,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "uq_facture_numero_tiers" UNIQUE ("numero", "tiers"),
        CONSTRAINT "ck_facture_statut" CHECK ("statut" IN ('DECLAREE', 'NON_DECLAREE'))
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_facture_date" ON "factures" ("dateFacture")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_facture_date"`);
    await queryRunner.query(`DROP TABLE "factures"`);
  }
}
