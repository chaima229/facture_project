import { IsIn, IsOptional } from 'class-validator';
import { STATUTS } from '../statut.js';
import type { Statut } from '../statut.js';
import { EstDate } from './est-date.validator.js';

export class UpdateStatutDto {
  @IsIn(STATUTS)
  statut: Statut;

  /** Pour DECLAREE : date de la déclaration (par défaut, aujourd'hui). Ignorée sinon. */
  @IsOptional()
  @EstDate()
  dateDeclaration?: string;
}
