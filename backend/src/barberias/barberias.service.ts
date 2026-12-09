
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BarberiasService {
    constructor(private readonly prisma: PrismaService) { }

    async findPublicBySlug(slug: string) {
        const barberia = await this.prisma.barberia.findFirst({
            where: {
                slug,
                estado: 'ACTIVA',
            },
            select: {
                id: true,
                nombre: true,
                slug: true,
                descripcion: true,
                direccion: true,
                telefono: true,
                logoUrl: true,
                zonaHoraria: true,
                diasAnticipacionReserva: true,
                permitirReservasMismoDia: true,
                permitirCancelacionesMismoDia: true,
            },
        });

        if (!barberia) {
            throw new NotFoundException(
                'La barbería no existe o no está disponible.',
            );
        }

        return barberia;
    }
}
