-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMIN', 'SUPERVISOR', 'TRABAJADOR');

-- CreateEnum
CREATE TYPE "TipoTurno" AS ENUM ('DIA', 'NOCHE');

-- CreateEnum
CREATE TYPE "EstadoPallet" AS ENUM ('ARMANDO', 'CERRADO', 'DESPACHADO', 'ANULADO');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lote" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "productor" TEXT NOT NULL,
    "variedad" TEXT NOT NULL,
    "kilos" INTEGER NOT NULL,
    "fechaRecepcion" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Turno" (
    "id" TEXT NOT NULL,
    "fecha" DATE NOT NULL,
    "tipo" "TipoTurno" NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "abiertoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cerradoEn" TIMESTAMP(3),

    CONSTRAINT "Turno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pallet" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "turnoId" TEXT NOT NULL,
    "trabajadorId" TEXT NOT NULL,
    "calibre" TEXT NOT NULL,
    "cajas" INTEGER NOT NULL,
    "estado" "EstadoPallet" NOT NULL DEFAULT 'ARMANDO',
    "tarifaAplicada" INTEGER,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pallet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tarifa" (
    "id" TEXT NOT NULL,
    "montoPorCaja" INTEGER NOT NULL,
    "vigenteDesde" TIMESTAMP(3) NOT NULL,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tarifa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoPallet" (
    "id" TEXT NOT NULL,
    "palletId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "detalle" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoPallet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Lote_codigo_key" ON "Lote"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Turno_fecha_tipo_key" ON "Turno"("fecha", "tipo");

-- CreateIndex
CREATE UNIQUE INDEX "Pallet_codigo_key" ON "Pallet"("codigo");

-- CreateIndex
CREATE INDEX "Pallet_estado_idx" ON "Pallet"("estado");

-- CreateIndex
CREATE INDEX "Pallet_trabajadorId_idx" ON "Pallet"("trabajadorId");

-- CreateIndex
CREATE INDEX "Pallet_turnoId_idx" ON "Pallet"("turnoId");

-- CreateIndex
CREATE INDEX "Tarifa_vigenteDesde_idx" ON "Tarifa"("vigenteDesde");

-- CreateIndex
CREATE INDEX "EventoPallet_palletId_idx" ON "EventoPallet"("palletId");

-- AddForeignKey
ALTER TABLE "Turno" ADD CONSTRAINT "Turno_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pallet" ADD CONSTRAINT "Pallet_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pallet" ADD CONSTRAINT "Pallet_turnoId_fkey" FOREIGN KEY ("turnoId") REFERENCES "Turno"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pallet" ADD CONSTRAINT "Pallet_trabajadorId_fkey" FOREIGN KEY ("trabajadorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoPallet" ADD CONSTRAINT "EventoPallet_palletId_fkey" FOREIGN KEY ("palletId") REFERENCES "Pallet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventoPallet" ADD CONSTRAINT "EventoPallet_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
