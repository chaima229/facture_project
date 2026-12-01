import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { STATUTS } from '../statut.js';
import type { Statut } from '../statut.js';
import { EstDate } from './est-date.validator.js';

const rogner = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateFactureDto {
  @Transform(rogner)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  numero: string;

  @Transform(rogner)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  tiers: string;

  @EstDate()
  dateFacture: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1_000_000_000)
  montantHT: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  tauxTVA: number;

  @IsOptional()
  @IsIn(STATUTS)
  statut?: Statut;

  /** Si la facture est déclarée et que la date est omise, on prend la date du jour. */
  @IsOptional()
  @EstDate()
  dateDeclaration?: string | null;

  @IsOptional()
  @Transform(rogner)
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
