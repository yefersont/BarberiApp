
import { Controller, Get, Param, Query } from '@nestjs/common';
import { DisponibilidadService } from './disponibilidad.service.js';
import { ConsultarDisponibilidadDto } from './dto/consultar-disponibilidad.dto.js';

@Controller('public/barberias/:slug/disponibilidad')
export class DisponibilidadController {
  constructor(
    private readonly disponibilidadService: DisponibilidadService,
  ) { }

  @Get()
  consultar(
    @Param('slug') slug: string,
    @Query() query: ConsultarDisponibilidadDto,
  ) {
    return this.disponibilidadService.consultar(slug, query);
  }
}
