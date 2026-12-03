import { PartialType } from '@nestjs/mapped-types';
import { CreateFactureDto } from './create-facture.dto.js';

export class UpdateFactureDto extends PartialType(CreateFactureDto) {}
