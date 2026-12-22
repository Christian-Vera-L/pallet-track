# PalletTrack

Sistema web que reemplaza el registro en papel de un packing de fruta: cada pallet tiene un código QR que muestra quién lo armó, cuándo y de qué lote viene, y calcula el pago por trato de cada trabajador.

> **Estado:** en desarrollo, semana 1 de 4. Ya funcionan el acceso por roles, el modelo de datos y los datos de demo. Lotes, turnos, pallets, QR y reportes llegan en las semanas 2 y 3.

La empresa (Frutícola Los Aromos), las personas, los productores y las tarifas son inventados.

## Demo

Demo publicado: https://pallet-track.vercel.app

| Rol | Email | Contraseña |
| --- | --- | --- |
| Administrador | `admin@pallettrack.demo` | `demo1234` |
| Supervisor | `supervisor@pallettrack.demo` | `demo1234` |
| Trabajador | `trabajador@pallettrack.demo` | `demo1234` |

## Funciones

- [x] Inicio de sesión con tres roles: administrador, supervisor y trabajador.
- [x] Menú y pantallas según el rol, con permisos validados en el servidor.
- [x] Producción y pago por trato del trabajador.
- [ ] Lotes, turnos y pallets con estados (armando, cerrado, despachado, anulado).
- [ ] Código QR por pallet que abre su ficha e historial.
- [ ] Panel con gráficos y reporte en Excel según el rol.

## Stack

Next.js 16 (App Router), TypeScript, Prisma 7, PostgreSQL, NextAuth.js, Tailwind CSS, Zod y Vitest.

## Decisiones técnicas

- **Los permisos se validan en el servidor.** Hay una sola matriz de permisos ([`src/lib/permisos.ts`](src/lib/permisos.ts)). Cada página y acción la consulta con `exigirRol()` o `exigirPermiso()` ([`src/lib/sesion.ts`](src/lib/sesion.ts)), que responden 403 si el rol no corresponde. El menú se arma a partir de la misma matriz. Ocultar un botón no basta.
- **La sesión se revisa contra la base en cada visita.** Si un administrador desactiva a un usuario, este pierde el acceso de inmediato, sin esperar a que venza su sesión.
- **La tarifa se copia al pallet cuando se cierra.** Las tarifas nunca se editan: se crea una nueva con su fecha de vigencia. Así, un cambio de tarifa a mitad de temporada no altera lo ya trabajado.
- **Los pallets y usuarios no se borran.** Un pallet con error se anula con motivo y queda en el historial. Los usuarios se desactivan.
- **Montos en pesos enteros.** No hay decimales ni errores de redondeo.
- **El login no revela qué falló.** Email inexistente, contraseña incorrecta o cuenta desactivada reciben el mismo mensaje y tardan lo mismo.

## Instalación

Requisitos: Node.js 22 o superior y PostgreSQL (o Docker).

```bash
git clone https://github.com/Christian-Vera-L/pallet-track.git
cd pallet-track
npm install

cp .env.example .env          # luego cambia NEXTAUTH_SECRET
docker compose up -d          # PostgreSQL local en el puerto 5432

npm run db:migrate            # crea las tablas
npm run db:seed               # carga los datos de demo
npm run dev                   # http://localhost:3000
```

Si no usas Docker, cambia `DATABASE_URL` en `.env` por la conexión a tu PostgreSQL.

### Variables de entorno

| Variable | Para qué sirve |
| --- | --- |
| `DATABASE_URL` | Conexión a PostgreSQL |
| `NEXTAUTH_SECRET` | Firma las sesiones. Genera uno con `openssl rand -base64 32` |
| `NEXTAUTH_URL` | URL pública de la app, por ejemplo `http://localhost:3000` |

## Tests y calidad

```bash
npm test             # Vitest: permisos y cálculo del pago
npm run lint
npm run typecheck
```

GitHub Actions corre lint, tipos, tests y build en cada push.

## Licencia

MIT
