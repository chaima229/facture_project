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
  periode,
  trimestreDe,
  ttcEnCentimes,
} from './calculs.js';
import { CreateFactureDto } from './dto/create-facture.dto.js';
import { QueryFacturesDto } from './dto/query-factures.dto.js';
import { UpdateFactureDto } from './dto/update-facture.dto.js';
import { UpdateStatutDto } from './dto/update-statut.dto.js';
import { Facture } from './facture.entity.js';
import { TRIMESTRES } from './statut.js';
import type { Statut, Trimestre } from './statut.js';

export interface FactureReponse {
  id: number;
  numero: string;
  tiers: string;
  dateFacture: string;
  montantHT: number;
  tauxTVA: number;
  montantTTC: number;
  statut: Statut;
  dateDeclaration: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Totaux {
  nombre: number;
  totalTTC: number;
}

export interface ResumeTrimestre {
  trimestre: Trimestre;
  declarees: Totaux;
  nonDeclarees: Totaux;
}

const MESSAGE_DOUBLON =
  'Une facture avec ce numéro existe déjà pour ce fournisseur / client';

@Injectable()
export class FacturesService {
  constructor(
    @InjectRepository(Facture) private readonly factures: Repository<Facture>,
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
        `(f.numero LIKE :motif ESCAPE '\\' OR f.tiers LIKE :motif ESCAPE '\\')`,
        { motif },
      );
    }
    qb.orderBy('f.dateFacture', 'DESC').addOrderBy('f.id', 'DESC');

    return (await qb.getMany()).map(versReponse);
  }

  /** Pour chaque trimestre de l'année : factures déclarées et non déclarées. */
  async resume(annee: number): Promise<ResumeTrimestre[]> {
    const { debut, fin } = periode(annee);
    const lignes = await this.factures
      .createQueryBuilder('f')
      .select(['f.dateFacture', 'f.statut', 'f.montantTTCCentimes'])
      .where('f.dateFacture >= :debut AND f.dateFacture < :fin', { debut, fin })
      .getMany();

    const centimes = new Map<
      string,
      { nombre: number; totalCentimes: number }
    >();
    for (const l of lignes) {
      const cle = `${trimestreDe(l.dateFacture)}-${l.statut}`;
      const cumul = centimes.get(cle) ?? { nombre: 0, totalCentimes: 0 };
      cumul.nombre += 1;
      cumul.totalCentimes += l.montantTTCCentimes;
      centimes.set(cle, cumul);
    }

    const totaux = (t: Trimestre, statut: Statut): Totaux => {
      const c = centimes.get(`${t}-${statut}`);
      return { nombre: c?.nombre ?? 0, totalTTC: enMontant(c?.totalCentimes ?? 0) };
    };
    return TRIMESTRES.map((t) => ({
      trimestre: t,
      declarees: totaux(t, 'DECLAREE'),
      nonDeclarees: totaux(t, 'NON_DECLAREE'),
    }));
  }

  async findOne(id: number): Promise<FactureReponse> {
    return versReponse(await this.trouver(id));
  }

  async create(dto: CreateFactureDto): Promise<FactureReponse> {
    const statut = dto.statut ?? 'NON_DECLAREE';
    const ht = enCentimes(dto.montantHT);
    const entite = this.factures.create({
      numero: dto.numero,
      tiers: dto.tiers,
      dateFacture: dto.dateFacture,
      montantHTCentimes: ht,
      tauxTVA: dto.tauxTVA,
      montantTTCCentimes: ttcEnCentimes(ht, dto.tauxTVA),
      statut,
      dateDeclaration:
        statut === 'DECLAREE' ? (dto.dateDeclaration ?? aujourdhui()) : null,
      notes: dto.notes ?? null,
    });
    try {
      return versReponse(await this.factures.save(entite));
    } catch (erreur) {
      throw convertirErreur(erreur);
    }
  }

  async update(id: number, dto: UpdateFactureDto): Promise<FactureReponse> {
    const actuelle = await this.trouver(id);
    const changements: Partial<Facture> = {};

    if (dto.numero !== undefined) changements.numero = dto.numero;
    if (dto.tiers !== undefined) changements.tiers = dto.tiers;
    if (dto.dateFacture !== undefined) changements.dateFacture = dto.dateFacture;
    if (dto.notes !== undefined) changements.notes = dto.notes ?? null;

    if (dto.montantHT !== undefined || dto.tauxTVA !== undefined) {
      const ht =
        dto.montantHT !== undefined
          ? enCentimes(dto.montantHT)
          : actuelle.montantHTCentimes;
      const taux = dto.tauxTVA ?? actuelle.tauxTVA;
      changements.montantHTCentimes = ht;
      changements.tauxTVA = taux;
      changements.montantTTCCentimes = ttcEnCentimes(ht, taux);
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
      if (!resultat.affected) throw new NotFoundException('Facture introuvable');
    } catch (erreur) {
      throw convertirErreur(erreur);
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

  private async trouver(id: number): Promise<Facture> {
    const facture = await this.factures.findOneBy({ id });
    if (!facture) throw new NotFoundException('Facture introuvable');
    return facture;
  }
}

function versReponse(f: Facture): FactureReponse {
  return {
    id: f.id,
    numero: f.numero,
    tiers: f.tiers,
    dateFacture: f.dateFacture,
    montantHT: enMontant(f.montantHTCentimes),
    tauxTVA: f.tauxTVA,
    montantTTC: enMontant(f.montantTTCCentimes),
    statut: f.statut,
    dateDeclaration: f.dateDeclaration,
    notes: f.notes,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

/** Violation d'unicité (numéro + fournisseur / client) → 409 ; le reste est relancé tel quel. */
function convertirErreur(erreur: unknown): unknown {
  const code = (erreur as { driverError?: { code?: string } })?.driverError
    ?.code;
  if (code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return new ConflictException(MESSAGE_DOUBLON);
  }
  return erreur;
}
