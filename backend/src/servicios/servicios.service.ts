
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ServiciosService {
    constructor(private readonly prisma: PrismaService) { }

    async findPublicByBarberiaSlug(slug: string) {
        const barberia = await this.prisma.barberia.findFirst({
            where: {
                slug,
                estado: 'ACTIVA',
            },
            select: {
                servicios: {
                    where: {
                        activo: true,
                    },
                    select: {
                        id: true,
                        nombre: true,
                        descripcion: true,
                        precio: true,
                        duracionMinutos: true,
                    },
                    orderBy: {
                        nombre: 'asc',
                    },
                },
            },
        });

        if (!barberia) {
            throw new NotFoundException(
                'La barbería no existe o no está disponible.',
            );
        }

        return barberia.servicios;
    }
}
