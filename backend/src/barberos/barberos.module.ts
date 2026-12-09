import { Module } from '@nestjs/common';
import { BarberosService } from './barberos.service.js';
import { BarberosController } from './barberos.controller.js';

@Module({
  controllers: [BarberosController],
  providers: [BarberosService],
})
export class BarberosModule {}
