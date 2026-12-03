import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { STATUTS } from '../statut.js';
import type { Statut } from '../statut.js';
import { EstDate } from './est-date.validator.js';

/** Au-delà, le tableau déborderait de la page A4 du modèle. */
export const MAX_LIGNES = 12;

const rogner = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class LigneDto {
  @Transform(rogner)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  designation: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(1_000)
  quantite: number;

  /** Prix unitaire TTC en dirhams. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10_000_000)
  prixUnitaire: number;
}

export class CreateFactureDto {
  /** Omis : numéro suivant automatiquement (dernier numéro + 1). */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(999_999)
  numero?: number;

  @EstDate()
  dateFacture: string;

  @Transform(rogner)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  clientNom: string;

  @IsOptional()
  @Transform(rogner)
  @IsString()
  @MaxLength(50)
  clientIce?: string | null;

  @IsOptional()
  @Transform(rogner)
  @IsString()
  @MaxLength(500)
  clientAdresse?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_LIGNES)
  @ValidateNested({ each: true })
  @Type(() => LigneDto)
  lignes: LigneDto[];

  @IsOptional()
  @Transform(rogner)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  modeReglement?: string;

  @IsOptional()
  @IsIn(STATUTS)
  statut?: Statut;

  /** Si la facture est déclarée et que la date est omise, on prend la date du jour. */
  @IsOptional()
  @EstDate()
  dateDeclaration?: string | null;
}
