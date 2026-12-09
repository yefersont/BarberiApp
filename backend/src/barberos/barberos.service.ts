
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BarberosService {
    constructor(private readonly prisma: PrismaService) { }

    async findPublicByBarberiaSlug(slug: string) {
        const barberia = await this.prisma.barberia.findFirst({
            where: {
                slug,
                estado: 'ACTIVA',
            },
            select: {
                barberos: {
                    where: {
                        activo: true,
                    },
                    orderBy: {
                        nombre: 'asc',
                    },
                    select: {
                        id: true,
                        nombre: true,
                        descripcion: true,
                        fotoUrl: true,
                        servicios: {
                            where: {
                                servicio: {
                                    is: {
                                        activo: true,
                                    },
                                },
                            },
                            select: {
                                servicio: {
                                    select: {
                                        id: true,
                                        nombre: true,
                                        precio: true,
                                        duracionMinutos: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!barberia) {
            throw new NotFoundException(
                'La barbería no existe o no está disponible.',
            );
        }

        return barberia.barberos.map((barbero) => ({
            id: barbero.id,
            nombre: barbero.nombre,
            descripcion: barbero.descripcion,
            fotoUrl: barbero.fotoUrl,
            servicios: barbero.servicios.map(
                (item) => item.servicio,
            ),
        }));
    }
}
