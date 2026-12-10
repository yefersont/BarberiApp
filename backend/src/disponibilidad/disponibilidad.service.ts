
import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';

import { PrismaService } from '../prisma/prisma.service.js';

import {
    EstadoBarberia,
    EstadoCita,
    ModoAsignacion,
} from '../generated/prisma/enums.js';

import { ConsultarDisponibilidadDto } from './dto/consultar-disponibilidad.dto.js';

const INTERVALO_SLOT_MINUTOS = 15;

type FranjaMinutos = {
    inicio: number;
    fin: number;
};

function minutosDeHora(fecha: Date): number {
    return fecha.getUTCHours() * 60 + fecha.getUTCMinutes();
}

function formatoHora(minutos: number): string {
    const horas = Math.floor(minutos / 60);
    const minutosRestantes = minutos % 60;

    return `${String(horas).padStart(2, '0')}:${String(minutosRestantes).padStart(2, '0')}`;
}

function sumarDias(fecha: string, cantidad: number): string {
    const [anio, mes, dia] = fecha.split('-').map(Number);

    const resultado = new Date(
        Date.UTC(anio, mes - 1, dia + cantidad),
    );

    const nuevoAnio = resultado.getUTCFullYear();
    const nuevoMes = String(resultado.getUTCMonth() + 1).padStart(2, '0');
    const nuevoDia = String(resultado.getUTCDate()).padStart(2, '0');

    return `${nuevoAnio}-${nuevoMes}-${nuevoDia}`;
}

function esFechaValida(fecha: string): boolean {
    const [anio, mes, dia] = fecha.split('-').map(Number);

    const resultado = new Date(Date.UTC(anio, mes - 1, dia));

    return (
        resultado.getUTCFullYear() === anio &&
        resultado.getUTCMonth() + 1 === mes &&
        resultado.getUTCDate() === dia
    );
}

@Injectable()
export class DisponibilidadService {
    constructor(private readonly prisma: PrismaService) { }

    async consultar(
        slug: string,
        query: ConsultarDisponibilidadDto,
    ) {
        const {
            servicioId,
            fecha,
            modoAsignacion,
            barberoId,
        } = query;

        // ==========================================
        // 1. VALIDAR FECHA Y MODO DE ASIGNACIÓN
        // ==========================================

        if (!esFechaValida(fecha)) {
            throw new BadRequestException(
                'La fecha indicada no es válida.',
            );
        }

        if (
            modoAsignacion === ModoAsignacion.CUALQUIER_DISPONIBLE &&
            barberoId
        ) {
            throw new BadRequestException(
                'No debes enviar barberoId cuando seleccionas cualquier barbero disponible.',
            );
        }

        const ahora = new Date();

        // ==========================================
        // 2. BUSCAR BARBERÍA
        // ==========================================

        const barberia = await this.prisma.barberia.findFirst({
            where: {
                slug,
                estado: EstadoBarberia.ACTIVA,
            },
            select: {
                id: true,
                nombre: true,
                slug: true,
                zonaHoraria: true,
                diasAnticipacionReserva: true,
                permitirReservasMismoDia: true,
            },
        });

        if (!barberia) {
            throw new NotFoundException(
                'La barbería no existe o no está disponible.',
            );
        }

        // ==========================================
        // 3. VALIDAR ANTICIPACIÓN DE LA RESERVA
        // ==========================================

        const hoy = formatInTimeZone(
            ahora,
            barberia.zonaHoraria,
            'yyyy-MM-dd',
        );

        if (fecha < hoy) {
            throw new BadRequestException(
                'No puedes consultar fechas anteriores a hoy.',
            );
        }

        const fechaMaxima = sumarDias(
            hoy,
            barberia.diasAnticipacionReserva,
        );

        if (fecha > fechaMaxima) {
            throw new BadRequestException(
                `Solo puedes reservar con ${barberia.diasAnticipacionReserva} días de anticipación.`,
            );
        }

        if (
            fecha === hoy &&
            !barberia.permitirReservasMismoDia
        ) {
            throw new BadRequestException(
                'Esta barbería no permite reservas para el mismo día.',
            );
        }

        // ==========================================
        // 4. CALCULAR LÍMITES DEL DÍA
        // ==========================================

        const siguienteDia = sumarDias(fecha, 1);

        const inicioDia = fromZonedTime(
            `${fecha}T00:00:00`,
            barberia.zonaHoraria,
        );

        const finDia = fromZonedTime(
            `${siguienteDia}T00:00:00`,
            barberia.zonaHoraria,
        );

        // La columna @db.Date se compara como fecha UTC,
        // independientemente de la zona horaria de la barbería.
        const fechaBase = new Date(`${fecha}T00:00:00.000Z`);

        const diaSemana = new Date(
            `${fecha}T12:00:00.000Z`,
        ).getUTCDay();

        // ==========================================
        // 5. BUSCAR SERVICIO
        // ==========================================

        const servicio = await this.prisma.servicio.findFirst({
            where: {
                id: servicioId,
                barberiaId: barberia.id,
                activo: true,
            },
            select: {
                id: true,
                nombre: true,
                precio: true,
                duracionMinutos: true,
            },
        });

        if (!servicio) {
            throw new NotFoundException(
                'El servicio no existe o no está disponible en esta barbería.',
            );
        }

        // ==========================================
        // 6. BUSCAR BARBEROS QUE REALIZAN EL SERVICIO
        // ==========================================

        const barberos = await this.prisma.barbero.findMany({
            where: {
                barberiaId: barberia.id,
                activo: true,

                servicios: {
                    some: {
                        servicioId: servicio.id,
                    },
                },

                ...(modoAsignacion === ModoAsignacion.BARBERO_ELEGIDO
                    ? { id: barberoId }
                    : {}),
            },

            select: {
                id: true,
                nombre: true,

                // Horarios habituales del día consultado
                horarios: {
                    where: {
                        diaSemana,
                    },
                    select: {
                        horaInicio: true,
                        horaFin: true,
                    },
                },

                // Horarios especiales que cubren esta fecha
                horariosEspeciales: {
                    where: {
                        fechaInicio: {
                            lte: fechaBase,
                        },
                        fechaFin: {
                            gte: fechaBase,
                        },
                    },
                    select: {
                        id: true,
                        dias: {
                            where: {
                                diaSemana,
                            },
                            select: {
                                intervalos: {
                                    select: {
                                        horaInicio: true,
                                        horaFin: true,
                                    },
                                },
                            },
                        },
                    },
                },

                // Bloqueos individuales del barbero
                bloqueos: {
                    where: {
                        fechaInicio: {
                            lt: finDia,
                        },
                        fechaFin: {
                            gt: inicioDia,
                        },
                    },
                    select: {
                        fechaInicio: true,
                        fechaFin: true,
                    },
                },

                // Citas que ocupan espacios del día
                citas: {
                    where: {
                        fechaInicio: {
                            lt: finDia,
                        },
                        fechaFin: {
                            gt: inicioDia,
                        },
                        OR: [
                            {
                                estado: EstadoCita.CONFIRMADA,
                            },
                            {
                                estado: EstadoCita.PENDIENTE_VERIFICACION,
                                expiraPendienteAt: {
                                    gt: ahora,
                                },
                            },
                        ],
                    },
                    select: {
                        fechaInicio: true,
                        fechaFin: true,
                    },
                },
            },
        });

        if (
            modoAsignacion === ModoAsignacion.BARBERO_ELEGIDO &&
            barberos.length === 0
        ) {
            throw new NotFoundException(
                'El barbero no está disponible o no realiza este servicio.',
            );
        }

        // ==========================================
        // 7. BUSCAR CIERRES GENERALES
        // ==========================================

        const cierresGenerales =
            await this.prisma.bloqueoBarberia.findMany({
                where: {
                    barberiaId: barberia.id,
                    fechaInicio: {
                        lt: finDia,
                    },
                    fechaFin: {
                        gt: inicioDia,
                    },
                },
                select: {
                    fechaInicio: true,
                    fechaFin: true,
                },
            });



        // ==========================================
        // 8. CALCULAR HORARIOS DISPONIBLES
        // ==========================================

        const horariosDisponibles = new Map<
            string,
            {
                horaFin: string;
                barberosDisponibles: Map<
                    string,
                    { id: string; nombre: string }
                >;
            }
        >();

        for (const barbero of barberos) {
            // ------------------------------------------
            // Seleccionar horario efectivo
            // ------------------------------------------

            if (barbero.horariosEspeciales.length > 1) {
                throw new ConflictException(
                    `El barbero ${barbero.nombre} tiene varios horarios especiales que se superponen para esta fecha.`,
                );
            }

            let franjas;

            if (barbero.horariosEspeciales.length === 1) {
                // Un horario especial reemplaza el habitual.
                // Si no tiene intervalos para ese día, no trabaja.
                franjas =
                    barbero.horariosEspeciales[0].dias.flatMap(
                        (dia) => dia.intervalos,
                    );
            } else {
                franjas = barbero.horarios;
            }

            const intervalos: FranjaMinutos[] = franjas
                .map((franja) => ({
                    inicio: minutosDeHora(franja.horaInicio),
                    fin: minutosDeHora(franja.horaFin),
                }))
                .filter(
                    (franja) => franja.fin > franja.inicio,
                );

            // ------------------------------------------
            // Construir intervalos ocupados
            // ------------------------------------------

            const ocupados = [
                ...barbero.bloqueos,
                ...barbero.citas,
                ...cierresGenerales,
            ];



            // ------------------------------------------
            // Generar posibles horas de inicio
            // ------------------------------------------

            for (const intervalo of intervalos) {
                const primerInicio =
                    Math.ceil(
                        intervalo.inicio / INTERVALO_SLOT_MINUTOS,
                    ) * INTERVALO_SLOT_MINUTOS;

                for (
                    let inicio = primerInicio;
                    inicio + servicio.duracionMinutos <= intervalo.fin;
                    inicio += INTERVALO_SLOT_MINUTOS
                ) {
                    const horaInicio = formatoHora(inicio);


                    const inicioCita = fromZonedTime(
                        `${fecha}T${horaInicio}:00`,
                        barberia.zonaHoraria,
                    );

                    const finCita = new Date(
                        inicioCita.getTime() +
                        servicio.duracionMinutos * 60_000,
                    );

                    // No ofrecer horas que ya pasaron.
                    if (
                        fecha === hoy &&
                        inicioCita.getTime() <= ahora.getTime()
                    ) {
                        continue;
                    }

                    // Comprobar solapamiento con citas y bloqueos.
                    const tieneConflicto = ocupados.some(
                        (ocupado) =>
                            inicioCita.getTime() <
                            ocupado.fechaFin.getTime() &&
                            finCita.getTime() >
                            ocupado.fechaInicio.getTime(),
                    );

                    if (
                        horaInicio >= '10:30' &&
                        horaInicio <= '12:15'
                    ) {
                        console.log('DEBUG SLOT:', {
                            barbero: barbero.nombre,
                            horaInicio,
                            horaFin: formatInTimeZone(
                                finCita,
                                barberia.zonaHoraria,
                                'HH:mm',
                            ),
                            inicioCita: inicioCita.toISOString(),
                            finCita: finCita.toISOString(),

                            cierres: cierresGenerales.map((cierre) => ({
                                inicio: cierre.fechaInicio.toISOString(),
                                fin: cierre.fechaFin.toISOString(),
                            })),

                            conflictos: ocupados.map((ocupado) => ({
                                inicio: ocupado.fechaInicio.toISOString(),
                                fin: ocupado.fechaFin.toISOString(),
                                hayConflicto:
                                    inicioCita.getTime() < ocupado.fechaFin.getTime() &&
                                    finCita.getTime() > ocupado.fechaInicio.getTime(),
                            })),
                        });
                    }

                    if (tieneConflicto) {
                        continue;
                    }

                    const horaFin = formatInTimeZone(
                        finCita,
                        barberia.zonaHoraria,
                        'HH:mm',
                    );

                    if (!horariosDisponibles.has(horaInicio)) {
                        horariosDisponibles.set(horaInicio, {
                            horaFin,
                            barberosDisponibles: new Map(),
                        });
                    }

                    horariosDisponibles
                        .get(horaInicio)!
                        .barberosDisponibles.set(barbero.id, {
                            id: barbero.id,
                            nombre: barbero.nombre,
                        });
                }
            }
        }

        // ==========================================
        // 9. DEVOLVER RESULTADO
        // ==========================================

        const horarios = [...horariosDisponibles.entries()]
            .sort(([horaA], [horaB]) =>
                horaA.localeCompare(horaB),
            )
            .map(([horaInicio, datos]) => ({
                horaInicio,
                horaFin: datos.horaFin,
                barberosDisponibles: [
                    ...datos.barberosDisponibles.values(),
                ].sort((a, b) => a.nombre.localeCompare(b.nombre)),
            }));

        return {
            barberia: {
                id: barberia.id,
                nombre: barberia.nombre,
                slug: barberia.slug,
                zonaHoraria: barberia.zonaHoraria,
            },

            servicio: {
                id: servicio.id,
                nombre: servicio.nombre,
                precio: servicio.precio.toString(),
                duracionMinutos: servicio.duracionMinutos,
            },

            fecha,
            modoAsignacion,
            intervaloMinutos: INTERVALO_SLOT_MINUTOS,
            horarios,
        };
    }
}
