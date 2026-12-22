# PalletTrack

Sistema web que reemplaza el registro en papel de un packing de fruta: cada pallet tiene un código QR que muestra quién lo armó, cuándo y de qué lote viene, y calcula el pago por trato de cada trabajador.

La empresa (Frutícola Los Aromos), las personas, los productores y las tarifas son inventados.

## Demo

Demo publicado: https://pallet-track.vercel.app

| Rol | Email | Contraseña |
| --- | --- | --- |
| Administrador | `admin@pallettrack.demo` | `demo1234` |
| Supervisor | `supervisor@pallettrack.demo` | `demo1234` |
| Trabajador | `trabajador@pallettrack.demo` | `demo1234` |

Los datos del demo se recargan todos los días a las 9:00 UTC (6:00 en Chile en verano), así que siempre hay producción de hoy y de la última semana, y lo que cambien otros visitantes no dura más de un día. El demo usa un plan gratuito: la primera visita después de un rato puede tardar unos segundos mientras la base de datos despierta.

![Recorrido de un pallet en el celular: se crea, muestra su QR, se cierra y se despacha, y el historial registra quién hizo cada cambio](docs/img/recorrido.gif)

<table>
  <tr>
    <td><img src="docs/img/panel.png" alt="Panel con cajas del día, pallets por estado y gráfico de los últimos 7 días" width="520"></td>
    <td><img src="docs/img/ficha-celular.png" alt="Ficha del pallet en el celular, con su código QR" width="220"></td>
  </tr>
  <tr>
    <td><img src="docs/img/reportes.png" alt="Reporte de producción por trabajador con descarga en Excel" width="520"></td>
    <td><img src="docs/img/etiqueta.png" alt="Etiqueta de 10 por 10 centímetros con el QR para pegar en el pallet" width="220"></td>
  </tr>
</table>

## Funciones

- Inicio de sesión con tres roles: administrador, supervisor y trabajador.
- Menú y pantallas según el rol, con permisos validados en el servidor.
- Producción y pago por trato del trabajador.
- Lotes con búsqueda, y turnos de día o de noche que se abren y se cierran.
- Pallets con estados (armando, cerrado, despachado, anulado) e historial de quién hizo cada cambio.
- Lista de pallets con filtros por fecha, lote, estado, trabajador y turno.
- Administración de usuarios y tarifas.
- Código QR por pallet que abre su ficha e historial, y etiqueta de 10 × 10 cm para imprimir.
- Panel con cajas del día, pallets por estado y gráfico de los últimos 7 días.
- Reporte por rango de fechas y descarga en Excel: el supervisor lo recibe sin tarifas ni pagos.

## Stack

Next.js 16 (App Router, Server Actions), TypeScript, Prisma 7, PostgreSQL, NextAuth.js, Tailwind CSS, Zod, qrcode, Recharts, ExcelJS, Vitest y Playwright.

## Decisiones técnicas

- **Los permisos se validan en el servidor.** Hay una sola matriz de permisos ([`src/lib/permisos.ts`](src/lib/permisos.ts)). Cada página y acción la consulta con `exigirRol()` o `exigirPermiso()` ([`src/lib/sesion.ts`](src/lib/sesion.ts)), que responden 403 si el rol no corresponde. El menú se arma a partir de la misma matriz. Ocultar un botón no basta.
- **La sesión se revisa contra la base en cada visita.** Si un administrador desactiva a un usuario, este pierde el acceso de inmediato, sin esperar a que venza su sesión.
- **La tarifa se copia al pallet cuando se cierra.** Las tarifas nunca se editan: se crea una nueva con su fecha de vigencia. Así, un cambio de tarifa a mitad de temporada no altera lo ya trabajado.
- **Los cambios de estado no se pisan.** Cada cambio es un `UPDATE ... WHERE estado IN (...)` dentro de una transacción, junto con su evento de historial. Si dos supervisores cierran el mismo pallet a la vez, solo el primero cambia la fila y el segundo ve "Este pallet ya fue cerrado". Las transiciones permitidas están en una función pura ([`src/lib/estados.ts`](src/lib/estados.ts)).
- **Un doble toque crea un solo pallet.** El formulario envía un id único (`solicitudId`) con restricción `UNIQUE` en la base: si llega dos veces, se devuelve el pallet ya creado.
- **Una sola consulta de producción.** El panel, el reporte, el Excel y "Mi producción" usan la misma función ([`src/lib/produccion.ts`](src/lib/produccion.ts)) y el mismo criterio: solo cuentan los pallets cerrados o despachados. Por eso sus totales siempre coinciden, y un test end-to-end lo comprueba abriendo el Excel descargado.
- **El QR es solo un enlace.** Contiene la dirección de la ficha (`/p/[id]`), así que la cámara normal del celular lo abre sin una app lectora. Si quien escanea no tiene sesión, entra y vuelve a ese pallet.
- **Fechas en hora de Chile.** El servidor corre en UTC, pero el turno toma la fecha de Chile al abrirse y la conserva aunque el turno de noche pase la medianoche.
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
| `PERMITIR_RECARGA_DEMO` | Opcional. Con `1`, habilita `/api/cron/recargar-demo`, que **borra todo** y vuelve a cargar los datos de demo. Solo para el demo público |
| `CRON_SECRET` | Opcional. Secreto que Vercel Cron envía a la recarga del demo; sin él, la ruta responde 401 |

## Tests y calidad

```bash
npm test             # Vitest: permisos, estados, validaciones, fechas y pago
npm run test:e2e     # Playwright: 26 tests en un celular de 375 px (borra la base local y recarga el seed)
npm run lint
npm run typecheck
```

GitHub Actions corre en cada push lint, tipos, tests unitarios y build, y además los tests end-to-end contra un PostgreSQL limpio.

Cada situación del diseño (login fallido, dos supervisores cerrando a la vez, cambio de tarifa, reporte sin datos, etc.) está revisada una por una en [`docs/situaciones.md`](docs/situaciones.md), con el test que la comprueba.

## Limitaciones conocidas

- Sin conexión no se pueden registrar pallets.
- Cada pallet es de un solo trabajador; los pallets armados entre varios quedan fuera.
- No incluye liquidaciones de sueldo, descuentos legales ni impresoras térmicas: la etiqueta se imprime desde el navegador.
- Escanear muchos pallets seguidos abre una página por código; para eso convendría una app con lector continuo.

## Licencia

MIT
