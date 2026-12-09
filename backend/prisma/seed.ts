

import "dotenv/config";
import bcrypt from "bcrypt";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { RolUsuario } from "../src/generated/prisma/enums.js";

// ==========================================
// CONFIGURACIÓN
// ==========================================

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL no está definida");
}

if (process.env.NODE_ENV === "production") {
    throw new Error("No se permite ejecutar el seeder en producción");
}

const adapter = new PrismaPg({
    connectionString,
    options: '-c timezone=UTC',
});
const prisma = new PrismaClient({ adapter });

const PASSWORD_DEMO = "Barbook123*";

// ==========================================
// UTILIDADES
// ==========================================

// Los campos @db.Time(0) utilizan DateTime.
// Solo importa la hora.
const hora = (h: number, m = 0) =>
    new Date(Date.UTC(1970, 0, 1, h, m, 0));

type Franja = {
    inicio: [number, number];
    fin: [number, number];
};

// 0 = domingo ... 6 = sábado
function franjasPorDia(
    domingo: Franja[],
): Record<number, Franja[]> {
    const normal: Franja[] = [
        { inicio: [8, 0], fin: [12, 0] },
        { inicio: [14, 0], fin: [19, 0] },
    ];

    return {
        0: domingo,
        1: normal,
        2: normal,
        3: normal,
        4: normal,
        5: normal,
        6: normal,
    };
}

// ==========================================
// LIMPIAR BASE DE DATOS
// ==========================================

async function limpiarBaseDeDatos() {
    console.log("Limpiando base de datos...");

    await prisma.verificacionOTP.deleteMany();
    await prisma.cita.deleteMany();

    await prisma.barberoServicio.deleteMany();
    await prisma.barberoUsuario.deleteMany();

    await prisma.horarioEspecialIntervalo.deleteMany();
    await prisma.horarioEspecialDia.deleteMany();
    await prisma.horarioEspecial.deleteMany();

    await prisma.horario.deleteMany();

    await prisma.bloqueoBarbero.deleteMany();
    await prisma.bloqueoBarberia.deleteMany();

    await prisma.invitacionRol.deleteMany();
    await prisma.invitacion.deleteMany();

    await prisma.rolUsuarioBarberia.deleteMany();
    await prisma.usuarioBarberia.deleteMany();

    await prisma.cuentaOAuth.deleteMany();

    await prisma.barbero.deleteMany();
    await prisma.servicio.deleteMany();

    await prisma.usuario.deleteMany();
    await prisma.barberia.deleteMany();

    console.log("Base de datos limpiada.");
}

// ==========================================
// CREAR BARBERÍA
// ==========================================

async function crearBarberia(config: {
    nombre: string;
    slug: string;
    direccion: string;
    telefono: string;
    descripcion: string;
    servicios: {
        nombre: string;
        precio: number;
        duracionMinutos: number;
    }[];
}) {
    return prisma.barberia.create({
        data: {
            nombre: config.nombre,
            slug: config.slug,
            direccion: config.direccion,
            telefono: config.telefono,
            descripcion: config.descripcion,

            zonaHoraria: "America/Bogota",

            permitirReservasMismoDia: true,
            permitirCancelacionesMismoDia: true,

            servicios: {
                create: config.servicios,
            },
        },
        include: {
            servicios: true,
        },
    });
}

// ==========================================
// CREAR BARBERO
// ==========================================

async function crearBarbero(params: {
    barberiaId: string;
    nombre: string;
    descripcion?: string;
    servicioIds: string[];
    franjas: Record<number, Franja[]>;
}) {
    const barbero = await prisma.barbero.create({
        data: {
            barberiaId: params.barberiaId,
            nombre: params.nombre,
            descripcion: params.descripcion,
        },
    });

    // Servicios que realiza el barbero
    await prisma.barberoServicio.createMany({
        data: params.servicioIds.map((servicioId) => ({
            barberiaId: params.barberiaId,
            barberoId: barbero.id,
            servicioId,
        })),
    });

    // Horarios habituales
    const horarios = Object.entries(params.franjas).flatMap(
        ([dia, franjas]) =>
            franjas.map((f) => ({
                barberiaId: params.barberiaId,
                barberoId: barbero.id,
                diaSemana: Number(dia),
                horaInicio: hora(...f.inicio),
                horaFin: hora(...f.fin),
            })),
    );

    await prisma.horario.createMany({
        data: horarios,
    });

    return barbero;
}

// ==========================================
// CREAR USUARIO CON MEMBRESÍA Y ROLES
// ==========================================

async function crearUsuarioConMembresia(params: {
    barberiaId: string;
    nombre: string;
    email: string;
    roles: RolUsuario[];
}) {
    const passwordHash = await bcrypt.hash(PASSWORD_DEMO, 10);

    const usuario = await prisma.usuario.create({
        data: {
            nombre: params.nombre,
            email: params.email,
            passwordHash,
        },
    });

    const membresia = await prisma.usuarioBarberia.create({
        data: {
            usuarioId: usuario.id,
            barberiaId: params.barberiaId,

            roles: {
                create: params.roles.map((rol) => ({
                    rol,
                })),
            },
        },
    });

    return { usuario, membresia };
}

// ==========================================
// MAIN
// ==========================================

async function main() {
    await limpiarBaseDeDatos();

    // ==========================================
    // GIANBARBER
    // ==========================================

    console.log("Creando GianBarber...");

    const franjasGian = franjasPorDia([
        { inicio: [8, 0], fin: [14, 0] },
    ]);

    const gianBarber = await crearBarberia({
        nombre: "GianBarber",
        slug: "gianbarber",
        direccion: "Calle 15 No 9 - 78",
        telefono: "3214567890",
        descripcion: "Barbería de Gian Franco.",

        servicios: [
            {
                nombre: "Corte",
                precio: 20000,
                duracionMinutos: 30,
            },
            {
                nombre: "Corte y barba",
                precio: 25000,
                duracionMinutos: 45,
            },
            {
                nombre: "Corte, barba y cejas",
                precio: 30000,
                duracionMinutos: 60,
            },
        ],
    });

    const gian = await crearUsuarioConMembresia({
        barberiaId: gianBarber.id,
        nombre: "Gian Franco",
        email: "gianfranco@gianbarber.com",
        roles: [
            RolUsuario.PROPIETARIO,
            RolUsuario.BARBERO,
        ],
    });

    const barberoGian = await crearBarbero({
        barberiaId: gianBarber.id,
        nombre: "Gian Franco",
        descripcion: "Propietario y barbero.",
        servicioIds: gianBarber.servicios.map((s) => s.id),
        franjas: franjasGian,
    });

    // Vincular cuenta de usuario con perfil de barbero
    await prisma.barberoUsuario.create({
        data: {
            barberoId: barberoGian.id,
            usuarioId: gian.usuario.id,
            barberiaId: gianBarber.id,
        },
    });

    // ==========================================
    // BARBERÍA LATINOS
    // ==========================================

    console.log("Creando Barbería Latinos...");

    const franjasLatinos = franjasPorDia([
        { inicio: [8, 0], fin: [12, 0] },
        { inicio: [14, 0], fin: [18, 0] },
    ]);

    const latinos = await crearBarberia({
        nombre: "Barbería Latinos",
        slug: "barberia-latinos",
        direccion: "Carrera 4 No 4 - 80",
        telefono: "3214567890",
        descripcion: "Barbería Latinos.",

        servicios: [
            {
                nombre: "Corte",
                precio: 25000,
                duracionMinutos: 30,
            },
            {
                nombre: "Corte y barba",
                precio: 30000,
                duracionMinutos: 45,
            },
            {
                nombre: "Corte, barba y cejas",
                precio: 35000,
                duracionMinutos: 60,
            },
        ],
    });

    // Administrador
    await crearUsuarioConMembresia({
        barberiaId: latinos.id,
        nombre: "Jeam Pierre",
        email: "jeampierre@barberialatinos.com",
        roles: [RolUsuario.ADMINISTRADOR],
    });

    // Barberos y sus respectivas cuentas
    for (const nombre of ["Juan", "Pepe", "Pacho", "Pepito"]) {
        const barbero = await crearBarbero({
            barberiaId: latinos.id,
            nombre,
            servicioIds: latinos.servicios.map((s) => s.id),
            franjas: franjasLatinos,
        });

        const cuenta = await crearUsuarioConMembresia({
            barberiaId: latinos.id,
            nombre,
            email: `${nombre.toLowerCase()}@barberialatinos.com`,
            roles: [RolUsuario.BARBERO],
        });

        await prisma.barberoUsuario.create({
            data: {
                barberoId: barbero.id,
                usuarioId: cuenta.usuario.id,
                barberiaId: latinos.id,
            },
        });
    }

    // ==========================================
    // RESUMEN
    // ==========================================

    console.log("\n==================================");
    console.log("SEED COMPLETADO CORRECTAMENTE");
    console.log("==================================");

    console.log("\nBarberías creadas: 2");
    console.log("GianBarber: 1 usuario y 1 barbero");
    console.log("Barbería Latinos: 5 usuarios y 4 barberos");

    console.log(`\nContraseña demo: ${PASSWORD_DEMO}`);

    console.log("\nUsuarios de prueba:");
    console.log("gianfranco@gianbarber.com (PROPIETARIO + BARBERO)");
    console.log("jeampierre@barberialatinos.com (ADMINISTRADOR)");
    console.log("juan@barberialatinos.com (BARBERO)");
    console.log("pepe@barberialatinos.com (BARBERO)");
    console.log("pacho@barberialatinos.com (BARBERO)");
    console.log("pepito@barberialatinos.com (BARBERO)");
}

// ==========================================
// EJECUCIÓN
// ==========================================

main()
    .catch((error) => {
        console.error("Error ejecutando el seeder:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
