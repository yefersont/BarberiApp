import { Module } from '@nestjs/common';
import { BarberiasService } from './barberias.service.js';
import { BarberiasController } from './barberias.controller.js';

@Module({
  controllers: [BarberiasController],
  providers: [BarberiasService],
})
export class BarberiasModule {}
