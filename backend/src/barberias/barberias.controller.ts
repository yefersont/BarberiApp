
import { Controller, Get, Param } from '@nestjs/common';
import { BarberiasService } from './barberias.service.js';

@Controller('public/barberias')
export class BarberiasController {
  constructor(
    private readonly barberiasService: BarberiasService,
  ) { }

  @Get(':slug')
  findPublicBySlug(@Param('slug') slug: string) {
    return this.barberiasService.findPublicBySlug(slug);
  }
}
