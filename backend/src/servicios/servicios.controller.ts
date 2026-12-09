
import { Controller, Get, Param } from '@nestjs/common';
import { ServiciosService } from './servicios.service.js';

@Controller('public/barberias/:slug/servicios')
export class ServiciosController {
  constructor(
    private readonly serviciosService: ServiciosService,
  ) { }

  @Get()
  findPublicByBarberiaSlug(@Param('slug') slug: string) {
    return this.serviciosService.findPublicByBarberiaSlug(slug);
  }
}
