import { Module } from '@nestjs/common';
import { DisponibilidadService } from './disponibilidad.service.js';
import { DisponibilidadController } from './disponibilidad.controller.js';

@Module({
  controllers: [DisponibilidadController],
  providers: [DisponibilidadService],
})
export class DisponibilidadModule {}
