import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  aujourdhui,
  enCentimes,
  enMontant,
  formaterNumero,
  periode,
  totalLigneEnCentimes,
  trimestreDe,
} from './calculs.js';
import { CreateFactureDto, LigneDto } from './dto/create-facture.dto.js';
import { QueryFacturesDto } from './dto/query-factures.dto.js';
import { UpdateFactureDto } from './dto/update-facture.dto.js';
import { UpdateStatutDto } from './dto/update-statut.dto.js';
import { EmetteurService } from './emetteur.service.js';
import { Facture } from './facture.entity.js';
import type { LigneStockee } from './facture.entity.js';
import { rendreFacturePdf } from './facture-pdf.js';
import { TRIMESTRES } from './statut.js';
import type { Statut, Trimestre } from './statut.js';

export interface LigneReponse {
  designation: string;
  quantite: number;
  prixUnitaire: number;
  total: number;
}

export interface FactureReponse {
  id: number;
  numero: number;
  numeroAffiche: string;
  dateFacture: string;
  clientNom: string;
  clientIce: string | null;
  clientAdresse: string | null;
  lignes: LigneReponse[];
  total: number;
  modeReglement: string;
  statut: Statut;
  dateDeclaration: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeTrimestre {
  trimestre: Trimestre;
  declarees: number;
  nonDeclarees: number;
}

export interface Client {
  nom: string;
  ice: string | null;
  adresse: string | null;
}

/** Tentatives de numérotation automatique si deux factures sont créées en même temps. */
const ESSAIS_NUMERO = 3;

@Injectable()
export class FacturesService {
  constructor(
    @InjectRepository(Facture) private readonly factures: Repository<Facture>,
    private readonly emetteur: EmetteurService,
  ) {}

  async findAll(query: QueryFacturesDto): Promise<FactureReponse[]> {
    if (query.trimestre && !query.annee) {
      throw new BadRequestException('annee est obligatoire avec trimestre');
    }

    const qb = this.factures.createQueryBuilder('f');
    if (query.annee) {
      const { debut, fin } = periode(query.annee, query.trimestre);
      qb.andWhere('f.dateFacture >= :debut AND f.dateFacture < :fin', {
        debut,
        fin,
      });
    }
    if (query.statut) {
      qb.andWhere('f.statut = :statut', { statut: query.statut });
    }
    if (query.q) {
      const motif = `%${query.q.replace(/[\\%_]/g, '\\$&')}%`;
      qb.andWhere(
        `(CAST(f.numero AS TEXT) LIKE :motif ESCAPE '\\' OR f.clientNom LIKE :motif ESCAPE '\\')`,
        { motif },
      );
    }
    qb.orderBy('f.numero', 'DESC');

    return (await qb.getMany()).map(versReponse);
  }

  /** Pour chaque trimestre de l'année : nombre de factures déclarées et non déclarées. */
  async resume(annee: number): Promise<ResumeTrimestre[]> {
    const { debut, fin } = periode(annee);
    const lignes = await this.factures
      .createQueryBuilder('f')
      .select(['f.dateFacture', 'f.statut'])
      .where('f.dateFacture >= :debut AND f.dateFacture < :fin', { debut, fin })
      .getMany();

    const resume = new Map<Trimestre, ResumeTrimestre>(
      TRIMESTRES.map((t) => [
        t,
        { trimestre: t, declarees: 0, nonDeclarees: 0 },
      ]),
    );
    for (const l of lignes) {
      const r = resume.get(trimestreDe(l.dateFacture))!;
      if (l.statut === 'DECLAREE') r.declarees += 1;
      else r.nonDeclarees += 1;
    }
    return [...resume.values()];
  }

  /** Dernier numéro émis + 1 (1 si aucune facture). */
  async prochainNumero(): Promise<{ numero: number; numeroAffiche: string }> {
    const numero = ((await this.factures.maximum('numero')) ?? 0) + 1;
    return { numero, numeroAffiche: formaterNumero(numero) };
  }

  /** Clients déjà facturés (dernières coordonnées connues), pour pré-remplir le formulaire. */
  async clients(): Promise<Client[]> {
    return this.factures.query(`
      SELECT clientNom AS nom, clientIce AS ice, clientAdresse AS adresse
      FROM factures
      WHERE id IN (SELECT MAX(id) FROM factures GROUP BY clientNom)
      ORDER BY clientNom
    `);
  }

  async findOne(id: number): Promise<FactureReponse> {
    return versReponse(await this.trouver(id));
  }

  async create(dto: CreateFactureDto): Promise<FactureReponse> {
    const statut = dto.statut ?? 'NON_DECLAREE';
    const lignes = versLignes(dto.lignes);
    const base = {
      dateFacture: dto.dateFacture,
      clientNom: dto.clientNom,
      clientIce: dto.clientIce || null,
      clientAdresse: dto.clientAdresse || null,
      lignes,
      totalCentimes: totalDesLignes(lignes),
      modeReglement: dto.modeReglement ?? 'Virement',
      statut,
      dateDeclaration:
        statut === 'DECLAREE' ? (dto.dateDeclaration ?? aujourdhui()) : null,
    };

    // Numéro demandé : une seule tentative. Sinon numéro automatique, avec nouvelle
    // tentative si une autre facture a pris le même numéro entre-temps.
    const essais = dto.numero ? 1 : ESSAIS_NUMERO;
    for (let essai = 1; ; essai++) {
      const numero = dto.numero ?? (await this.prochainNumero()).numero;
      try {
        const facture = await this.factures.save(
          this.factures.create({ ...base, numero }),
        );
        return versReponse(facture);
      } catch (erreur) {
        if (!estDoublon(erreur)) throw erreur;
        if (essai >= essais) {
          throw new ConflictException(
            `Le numéro ${formaterNumero(numero)} est déjà utilisé`,
          );
        }
      }
    }
  }

  async update(id: number, dto: UpdateFactureDto): Promise<FactureReponse> {
    const actuelle = await this.trouver(id);
    const changements: Partial<Facture> = {};

    if (dto.numero !== undefined) changements.numero = dto.numero;
    if (dto.dateFacture !== undefined)
      changements.dateFacture = dto.dateFacture;
    if (dto.clientNom !== undefined) changements.clientNom = dto.clientNom;
    if (dto.clientIce !== undefined)
      changements.clientIce = dto.clientIce || null;
    if (dto.clientAdresse !== undefined) {
      changements.clientAdresse = dto.clientAdresse || null;
    }
    if (dto.modeReglement !== undefined)
      changements.modeReglement = dto.modeReglement;

    if (dto.lignes !== undefined) {
      const lignes = versLignes(dto.lignes);
      changements.lignes = lignes;
      changements.totalCentimes = totalDesLignes(lignes);
    }

    if (dto.statut !== undefined || dto.dateDeclaration !== undefined) {
      const statut = dto.statut ?? actuelle.statut;
      changements.statut = statut;
      changements.dateDeclaration =
        statut === 'DECLAREE'
          ? (dto.dateDeclaration ?? actuelle.dateDeclaration ?? aujourdhui())
          : null;
    }

    if (Object.keys(changements).length === 0) return versReponse(actuelle);

    try {
      // UPDATE ... WHERE id : pas de lecture puis save(), qui recréerait
      // la ligne si elle était supprimée entre-temps.
      const resultat = await this.factures.update({ id }, changements);
      if (!resultat.affected)
        throw new NotFoundException('Facture introuvable');
    } catch (erreur) {
      if (estDoublon(erreur)) {
        throw new ConflictException(
          `Le numéro ${formaterNumero(changements.numero ?? actuelle.numero)} est déjà utilisé`,
        );
      }
      throw erreur;
    }
    return this.findOne(id);
  }

  setStatut(id: number, dto: UpdateStatutDto): Promise<FactureReponse> {
    return this.update(id, {
      statut: dto.statut,
      dateDeclaration: dto.dateDeclaration,
    });
  }

  async remove(id: number): Promise<void> {
    const resultat = await this.factures.delete({ id });
    if (!resultat.affected) throw new NotFoundException('Facture introuvable');
  }

  /** Génère le PDF de la facture avec vos informations et votre signature. */
  async genererPdf(id: number): Promise<{ pdf: Buffer; nomFichier: string }> {
    const f = await this.trouver(id);
    const { emetteur, signature } = await this.emetteur.charger();
    const pdf = await rendreFacturePdf(
      {
        numeroAffiche: formaterNumero(f.numero),
        dateFacture: f.dateFacture,
        clientNom: f.clientNom,
        clientIce: f.clientIce,
        clientAdresse: f.clientAdresse,
        lignes: f.lignes.map((l) => ({
          ...l,
          totalCentimes: totalLigneEnCentimes(
            l.quantite,
            l.prixUnitaireCentimes,
          ),
        })),
        totalCentimes: f.totalCentimes,
        modeReglement: f.modeReglement,
      },
      emetteur,
      signature,
    );
    return { pdf, nomFichier: `Facture-${formaterNumero(f.numero)}.pdf` };
  }

  private async trouver(id: number): Promise<Facture> {
    const facture = await this.factures.findOneBy({ id });
    if (!facture) throw new NotFoundException('Facture introuvable');
    return facture;
  }
}

function versLignes(lignes: LigneDto[]): LigneStockee[] {
  return lignes.map((l) => ({
    designation: l.designation,
    quantite: l.quantite,
    prixUnitaireCentimes: enCentimes(l.prixUnitaire),
  }));
}

function totalDesLignes(lignes: LigneStockee[]): number {
  return lignes.reduce(
    (somme, l) =>
      somme + totalLigneEnCentimes(l.quantite, l.prixUnitaireCentimes),
    0,
  );
}

function versReponse(f: Facture): FactureReponse {
  return {
    id: f.id,
    numero: f.numero,
    numeroAffiche: formaterNumero(f.numero),
    dateFacture: f.dateFacture,
    clientNom: f.clientNom,
    clientIce: f.clientIce,
    clientAdresse: f.clientAdresse,
    lignes: f.lignes.map((l) => ({
      designation: l.designation,
      quantite: l.quantite,
      prixUnitaire: enMontant(l.prixUnitaireCentimes),
      total: enMontant(
        totalLigneEnCentimes(l.quantite, l.prixUnitaireCentimes),
      ),
    })),
    total: enMontant(f.totalCentimes),
    modeReglement: f.modeReglement,
    statut: f.statut,
    dateDeclaration: f.dateDeclaration,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

/** Violation d'unicité sur le numéro (SQLite). */
function estDoublon(erreur: unknown): boolean {
  return (
    (erreur as { driverError?: { code?: string } })?.driverError?.code ===
    'SQLITE_CONSTRAINT_UNIQUE'
  );
}
