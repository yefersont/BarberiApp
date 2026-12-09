import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { CitasModule } from './citas/citas.module.js';
import { BarberiasModule } from './barberias/barberias.module.js';
import { ServiciosModule } from './servicios/servicios.module.js';
import { BarberosModule } from './barberos/barberos.module.js';
import { DisponibilidadModule } from './disponibilidad/disponibilidad.module.js';

@Module({
  imports: [PrismaModule, CitasModule, BarberiasModule, ServiciosModule, BarberosModule, DisponibilidadModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
