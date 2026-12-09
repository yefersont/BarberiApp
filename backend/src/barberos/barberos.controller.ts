
import { Controller, Get, Param } from '@nestjs/common';
import { BarberosService } from './barberos.service.js';

@Controller('public/barberias/:slug/barberos')
export class BarberosController {
  constructor(
    private readonly barberosService: BarberosService,
  ) { }

  @Get()
  findPublicByBarberiaSlug(@Param('slug') slug: string) {
    return this.barberosService.findPublicByBarberiaSlug(slug);
  }
}
