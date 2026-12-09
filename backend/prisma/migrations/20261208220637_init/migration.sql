-- CreateEnum
CREATE TYPE "EstadoBarberia" AS ENUM ('ACTIVA', 'INACTIVA');

-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('PROPIETARIO', 'ADMINISTRADOR', 'BARBERO');

-- CreateEnum
CREATE TYPE "EstadoInvitacion" AS ENUM ('PENDIENTE', 'ACEPTADA', 'EXPIRADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "EstadoCita" AS ENUM ('PENDIENTE_VERIFICACION', 'CONFIRMADA', 'CANCELADA', 'COMPLETADA', 'NO_ASISTIO', 'EXPIRADA');

-- CreateEnum
CREATE TYPE "ModoAsignacion" AS ENUM ('BARBERO_ELEGIDO', 'CUALQUIER_DISPONIBLE');

-- CreateEnum
CREATE TYPE "TipoBloqueo" AS ENUM ('DESCANSO', 'VACACIONES', 'PERMISO', 'PERSONAL', 'OTRO');

-- CreateEnum
CREATE TYPE "EstadoVerificacionOTP" AS ENUM ('PENDIENTE', 'VERIFICADO', 'EXPIRADO', 'BLOQUEADO', 'INVALIDADO');

-- CreateEnum
CREATE TYPE "ProveedorOAuth" AS ENUM ('GOOGLE');

-- CreateTable
CREATE TABLE "Barberia" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descripcion" TEXT,
    "direccion" TEXT,
    "telefono" TEXT,
    "logoUrl" TEXT,
    "zonaHoraria" TEXT NOT NULL DEFAULT 'America/Bogota',
    "estado" "EstadoBarberia" NOT NULL DEFAULT 'ACTIVA',
    "diasAnticipacionReserva" INTEGER NOT NULL DEFAULT 30,
    "permitirReservasMismoDia" BOOLEAN NOT NULL DEFAULT true,
    "permitirCancelacionesMismoDia" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Barberia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CuentaOAuth" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "proveedor" "ProveedorOAuth" NOT NULL,
    "proveedorUsuarioId" TEXT NOT NULL,
    "emailProveedor" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CuentaOAuth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UsuarioBarberia" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsuarioBarberia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolUsuarioBarberia" (
    "id" TEXT NOT NULL,
    "membresiaId" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL,

    CONSTRAINT "RolUsuarioBarberia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Invitacion" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "estado" "EstadoInvitacion" NOT NULL DEFAULT 'PENDIENTE',
    "expiraAt" TIMESTAMP(3) NOT NULL,
    "aceptadaAt" TIMESTAMP(3),
    "aceptadaPorUsuarioId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invitacion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvitacionRol" (
    "id" TEXT NOT NULL,
    "invitacionId" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL,

    CONSTRAINT "InvitacionRol_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Barbero" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "fotoUrl" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Barbero_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarberoUsuario" (
    "barberoId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,

    CONSTRAINT "BarberoUsuario_pkey" PRIMARY KEY ("barberoId")
);

-- CreateTable
CREATE TABLE "Servicio" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "precio" DECIMAL(10,2) NOT NULL,
    "duracionMinutos" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Servicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BarberoServicio" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "servicioId" TEXT NOT NULL,

    CONSTRAINT "BarberoServicio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Horario" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "horaInicio" TIME(0) NOT NULL,
    "horaFin" TIME(0) NOT NULL,

    CONSTRAINT "Horario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioEspecial" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "fechaInicio" DATE NOT NULL,
    "fechaFin" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HorarioEspecial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioEspecialDia" (
    "id" TEXT NOT NULL,
    "horarioEspecialId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,

    CONSTRAINT "HorarioEspecialDia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioEspecialIntervalo" (
    "id" TEXT NOT NULL,
    "horarioEspecialDiaId" TEXT NOT NULL,
    "horaInicio" TIME(0) NOT NULL,
    "horaFin" TIME(0) NOT NULL,

    CONSTRAINT "HorarioEspecialIntervalo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BloqueoBarbero" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "fechaInicio" TIMESTAMPTZ(3) NOT NULL,
    "fechaFin" TIMESTAMPTZ(3) NOT NULL,
    "tipo" "TipoBloqueo" NOT NULL,
    "motivo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloqueoBarbero_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BloqueoBarberia" (
    "id" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "fechaInicio" TIMESTAMPTZ(3) NOT NULL,
    "fechaFin" TIMESTAMPTZ(3) NOT NULL,
    "tipo" "TipoBloqueo" NOT NULL,
    "motivo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloqueoBarberia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cita" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "tokenGestionHash" TEXT NOT NULL,
    "barberiaId" TEXT NOT NULL,
    "barberoId" TEXT NOT NULL,
    "servicioId" TEXT NOT NULL,
    "modoAsignacion" "ModoAsignacion" NOT NULL,
    "clienteNombre" TEXT NOT NULL,
    "clienteTelefono" TEXT NOT NULL,
    "servicioNombreSnapshot" TEXT NOT NULL,
    "barberoNombreSnapshot" TEXT NOT NULL,
    "precioSnapshot" DECIMAL(10,2) NOT NULL,
    "duracionMinutosSnapshot" INTEGER NOT NULL,
    "fechaInicio" TIMESTAMPTZ(3) NOT NULL,
    "fechaFin" TIMESTAMPTZ(3) NOT NULL,
    "estado" "EstadoCita" NOT NULL DEFAULT 'PENDIENTE_VERIFICACION',
    "expiraPendienteAt" TIMESTAMPTZ(3),
    "canceladaAt" TIMESTAMPTZ(3),
    "motivoCancelacion" TEXT,
    "confirmadaAt" TIMESTAMPTZ(3),
    "completadaAt" TIMESTAMPTZ(3),
    "noAsistioAt" TIMESTAMPTZ(3),
    "reprogramadaDesdeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cita_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificacionOTP" (
    "id" TEXT NOT NULL,
    "citaId" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "estado" "EstadoVerificacionOTP" NOT NULL DEFAULT 'PENDIENTE',
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "maxIntentos" INTEGER NOT NULL DEFAULT 5,
    "expiraAt" TIMESTAMPTZ(3) NOT NULL,
    "verificadoAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificacionOTP_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Barberia_slug_key" ON "Barberia"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "CuentaOAuth_usuarioId_idx" ON "CuentaOAuth"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "CuentaOAuth_proveedor_proveedorUsuarioId_key" ON "CuentaOAuth"("proveedor", "proveedorUsuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "CuentaOAuth_usuarioId_proveedor_key" ON "CuentaOAuth"("usuarioId", "proveedor");

-- CreateIndex
CREATE UNIQUE INDEX "UsuarioBarberia_usuarioId_key" ON "UsuarioBarberia"("usuarioId");

-- CreateIndex
CREATE INDEX "UsuarioBarberia_barberiaId_idx" ON "UsuarioBarberia"("barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "UsuarioBarberia_usuarioId_barberiaId_key" ON "UsuarioBarberia"("usuarioId", "barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "RolUsuarioBarberia_membresiaId_rol_key" ON "RolUsuarioBarberia"("membresiaId", "rol");

-- CreateIndex
CREATE UNIQUE INDEX "Invitacion_tokenHash_key" ON "Invitacion"("tokenHash");

-- CreateIndex
CREATE INDEX "Invitacion_barberiaId_email_idx" ON "Invitacion"("barberiaId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "InvitacionRol_invitacionId_rol_key" ON "InvitacionRol"("invitacionId", "rol");

-- CreateIndex
CREATE INDEX "Barbero_barberiaId_idx" ON "Barbero"("barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Barbero_id_barberiaId_key" ON "Barbero"("id", "barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "BarberoUsuario_barberoId_key" ON "BarberoUsuario"("barberoId");

-- CreateIndex
CREATE UNIQUE INDEX "BarberoUsuario_usuarioId_key" ON "BarberoUsuario"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "BarberoUsuario_barberoId_barberiaId_key" ON "BarberoUsuario"("barberoId", "barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "BarberoUsuario_usuarioId_barberiaId_key" ON "BarberoUsuario"("usuarioId", "barberiaId");

-- CreateIndex
CREATE INDEX "Servicio_barberiaId_idx" ON "Servicio"("barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Servicio_id_barberiaId_key" ON "Servicio"("id", "barberiaId");

-- CreateIndex
CREATE INDEX "BarberoServicio_barberiaId_idx" ON "BarberoServicio"("barberiaId");

-- CreateIndex
CREATE UNIQUE INDEX "BarberoServicio_barberoId_servicioId_key" ON "BarberoServicio"("barberoId", "servicioId");

-- CreateIndex
CREATE INDEX "Horario_barberiaId_barberoId_diaSemana_idx" ON "Horario"("barberiaId", "barberoId", "diaSemana");

-- CreateIndex
CREATE INDEX "HorarioEspecial_barberiaId_barberoId_fechaInicio_fechaFin_idx" ON "HorarioEspecial"("barberiaId", "barberoId", "fechaInicio", "fechaFin");

-- CreateIndex
CREATE UNIQUE INDEX "HorarioEspecialDia_horarioEspecialId_diaSemana_key" ON "HorarioEspecialDia"("horarioEspecialId", "diaSemana");

-- CreateIndex
CREATE INDEX "BloqueoBarbero_barberiaId_barberoId_fechaInicio_fechaFin_idx" ON "BloqueoBarbero"("barberiaId", "barberoId", "fechaInicio", "fechaFin");

-- CreateIndex
CREATE INDEX "BloqueoBarberia_barberiaId_fechaInicio_fechaFin_idx" ON "BloqueoBarberia"("barberiaId", "fechaInicio", "fechaFin");

-- CreateIndex
CREATE UNIQUE INDEX "Cita_codigo_key" ON "Cita"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Cita_tokenGestionHash_key" ON "Cita"("tokenGestionHash");

-- CreateIndex
CREATE UNIQUE INDEX "Cita_reprogramadaDesdeId_key" ON "Cita"("reprogramadaDesdeId");

-- CreateIndex
CREATE INDEX "Cita_barberiaId_fechaInicio_idx" ON "Cita"("barberiaId", "fechaInicio");

-- CreateIndex
CREATE INDEX "Cita_barberiaId_estado_idx" ON "Cita"("barberiaId", "estado");

-- CreateIndex
CREATE INDEX "Cita_barberiaId_clienteTelefono_idx" ON "Cita"("barberiaId", "clienteTelefono");

-- CreateIndex
CREATE INDEX "Cita_barberoId_fechaInicio_fechaFin_idx" ON "Cita"("barberoId", "fechaInicio", "fechaFin");

-- CreateIndex
CREATE INDEX "VerificacionOTP_citaId_estado_idx" ON "VerificacionOTP"("citaId", "estado");

-- AddForeignKey
ALTER TABLE "CuentaOAuth" ADD CONSTRAINT "CuentaOAuth_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UsuarioBarberia" ADD CONSTRAINT "UsuarioBarberia_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UsuarioBarberia" ADD CONSTRAINT "UsuarioBarberia_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolUsuarioBarberia" ADD CONSTRAINT "RolUsuarioBarberia_membresiaId_fkey" FOREIGN KEY ("membresiaId") REFERENCES "UsuarioBarberia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitacion" ADD CONSTRAINT "Invitacion_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitacion" ADD CONSTRAINT "Invitacion_aceptadaPorUsuarioId_fkey" FOREIGN KEY ("aceptadaPorUsuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvitacionRol" ADD CONSTRAINT "InvitacionRol_invitacionId_fkey" FOREIGN KEY ("invitacionId") REFERENCES "Invitacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Barbero" ADD CONSTRAINT "Barbero_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberoUsuario" ADD CONSTRAINT "BarberoUsuario_barberoId_barberiaId_fkey" FOREIGN KEY ("barberoId", "barberiaId") REFERENCES "Barbero"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberoUsuario" ADD CONSTRAINT "BarberoUsuario_usuarioId_barberiaId_fkey" FOREIGN KEY ("usuarioId", "barberiaId") REFERENCES "UsuarioBarberia"("usuarioId", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Servicio" ADD CONSTRAINT "Servicio_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberoServicio" ADD CONSTRAINT "BarberoServicio_barberoId_barberiaId_fkey" FOREIGN KEY ("barberoId", "barberiaId") REFERENCES "Barbero"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberoServicio" ADD CONSTRAINT "BarberoServicio_servicioId_barberiaId_fkey" FOREIGN KEY ("servicioId", "barberiaId") REFERENCES "Servicio"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Horario" ADD CONSTRAINT "Horario_barberoId_barberiaId_fkey" FOREIGN KEY ("barberoId", "barberiaId") REFERENCES "Barbero"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioEspecial" ADD CONSTRAINT "HorarioEspecial_barberoId_barberiaId_fkey" FOREIGN KEY ("barberoId", "barberiaId") REFERENCES "Barbero"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioEspecialDia" ADD CONSTRAINT "HorarioEspecialDia_horarioEspecialId_fkey" FOREIGN KEY ("horarioEspecialId") REFERENCES "HorarioEspecial"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HorarioEspecialIntervalo" ADD CONSTRAINT "HorarioEspecialIntervalo_horarioEspecialDiaId_fkey" FOREIGN KEY ("horarioEspecialDiaId") REFERENCES "HorarioEspecialDia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloqueoBarbero" ADD CONSTRAINT "BloqueoBarbero_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloqueoBarbero" ADD CONSTRAINT "BloqueoBarbero_barberoId_barberiaId_fkey" FOREIGN KEY ("barberoId", "barberiaId") REFERENCES "Barbero"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BloqueoBarberia" ADD CONSTRAINT "BloqueoBarberia_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_reprogramadaDesdeId_fkey" FOREIGN KEY ("reprogramadaDesdeId") REFERENCES "Cita"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_barberiaId_fkey" FOREIGN KEY ("barberiaId") REFERENCES "Barberia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_barberoId_barberiaId_fkey" FOREIGN KEY ("barberoId", "barberiaId") REFERENCES "Barbero"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cita" ADD CONSTRAINT "Cita_servicioId_barberiaId_fkey" FOREIGN KEY ("servicioId", "barberiaId") REFERENCES "Servicio"("id", "barberiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificacionOTP" ADD CONSTRAINT "VerificacionOTP_citaId_fkey" FOREIGN KEY ("citaId") REFERENCES "Cita"("id") ON DELETE CASCADE ON UPDATE CASCADE;
