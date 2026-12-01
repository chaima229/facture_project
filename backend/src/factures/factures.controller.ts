import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CreateFactureDto } from './dto/create-facture.dto.js';
import { QueryFacturesDto, ResumeQueryDto } from './dto/query-factures.dto.js';
import { UpdateFactureDto } from './dto/update-facture.dto.js';
import { UpdateStatutDto } from './dto/update-statut.dto.js';
import { FacturesService } from './factures.service.js';

@Controller('factures')
export class FacturesController {
  constructor(private readonly service: FacturesService) {}

  @Get()
  findAll(@Query() query: QueryFacturesDto) {
    return this.service.findAll(query);
  }

  // Déclarée avant ':id' pour ne pas être prise pour un identifiant.
  @Get('resume')
  resume(@Query() query: ResumeQueryDto) {
    return this.service.resume(query.annee);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateFactureDto) {
    return this.service.create(dto);
  }

  @Patch(':id/statut')
  setStatut(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatutDto,
  ) {
    return this.service.setStatut(id, dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateFactureDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
