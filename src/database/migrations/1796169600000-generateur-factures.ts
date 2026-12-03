import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Passage du suivi de montants au générateur de factures : numéro séquentiel,
 * client (nom, ICE, adresse), lignes de facture, mode de règlement.
 * L'ancienne table est conservée sous le nom « factures_v1 » : rien n'est supprimé.
 */
export class GenerateurFactures1796169600000 implements MigrationInterface {
  name = 'GenerateurFactures1796169600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Les noms d'index sont uniques dans toute la base : on libère celui de l'ancienne table.
    await queryRunner.query(`DROP INDEX "idx_facture_date"`);
    await queryRunner.query(`ALTER TABLE "factures" RENAME TO "factures_v1"`);

    await queryRunner.query(`
      CREATE TABLE "factures" (
        "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
        "numero" integer NOT NULL,
        "dateFacture" varchar(10) NOT NULL,
        "clientNom" varchar(200) NOT NULL COLLATE NOCASE,
        "clientIce" varchar(50),
        "clientAdresse" varchar(500),
        "lignes" text NOT NULL,
        "totalCentimes" integer NOT NULL,
        "modeReglement" varchar(50) NOT NULL DEFAULT ('Virement'),
        "statut" varchar(12) NOT NULL DEFAULT ('NON_DECLAREE'),
        "dateDeclaration" varchar(10),
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        CONSTRAINT "uq_facture_numero" UNIQUE ("numero"),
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
    await queryRunner.query(`ALTER TABLE "factures_v1" RENAME TO "factures"`);
    await queryRunner.query(
      `CREATE INDEX "idx_facture_date" ON "factures" ("dateFacture")`,
    );
  }
}
