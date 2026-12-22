# Qué debe pasar en cada situación

Cada situación del diseño del proyecto, con lo que hace la app y el test que lo comprueba. Los tests end-to-end (`e2e/`) corren en un celular de 375 px contra la app y una base PostgreSQL reales, en cada push. Los unitarios están en `src/lib/*.test.ts`.

## Acceso

| Situación | Qué pasa | Comprobado en |
| --- | --- | --- |
| Email o contraseña incorrectos | Mensaje "Email o contraseña incorrectos", sin decir cuál falló | `e2e/situaciones.spec.ts` · email o contraseña incorrectos |
| Usuario desactivado intenta entrar | Se rechaza con el mismo mensaje | `e2e/situaciones.spec.ts` · un usuario desactivado no entra |
| Trabajador abre `/admin` | Página 403 y ningún dato cargado | `e2e/situaciones.spec.ts` · el trabajador que abre /admin |
| Trabajador llama directo a la acción de cerrar pallet | El servidor responde 403 y el pallet no cambia | `e2e/situaciones.spec.ts` · el trabajador que llama directo a la acción de cerrar |
| Alguien escanea un QR sin sesión | Va a `/login` y, al entrar, vuelve a ese pallet | `e2e/reportes.spec.ts` · al escanear un QR sin sesión |

## Turnos y lotes

| Situación | Qué pasa | Comprobado en |
| --- | --- | --- |
| Se abre un segundo turno de la misma fecha y tipo | Se rechaza y muestra el enlace al existente | `e2e/pallets.spec.ts` · no se abre un segundo turno igual |
| Se cierra un turno con pallets en armado | Se rechaza y lista los pallets pendientes | `e2e/pallets.spec.ts` · ni se cierra uno con pallets en armado |
| Se crea un lote con código repetido | Error en el campo código, sin perder lo escrito | `e2e/pallets.spec.ts` · un código de lote repetido |
| Turno de noche pasa la medianoche | El turno guarda la fecha de Chile en que se abrió, y los pallets siguen en él porque se asignan al turno abierto, no a la fecha | `src/lib/fechas.test.ts` · a las 23:30 de Chile sigue siendo el mismo día |

## Pallets

| Situación | Qué pasa | Comprobado en |
| --- | --- | --- |
| No hay turno abierto | El formulario se bloquea y explica el motivo | `e2e/situaciones.spec.ts` · sin turno abierto |
| Cajas en 0, negativas o con decimales | Error en el campo y nada se guarda | `e2e/pallets.spec.ts` · cajas en 0, negativas o con decimales; `src/lib/validaciones.test.ts` |
| Doble toque en Crear pallet | Se crea uno solo | `e2e/pallets.spec.ts` · doble envío del formulario |
| Se cierra un pallet correcto | Pasa a `CERRADO`, copia la tarifa y registra el evento | `e2e/situaciones.spec.ts` · al cerrar se copia la tarifa vigente |
| No existe una tarifa vigente al cerrar | Se rechaza y pide avisar al administrador | `e2e/situaciones.spec.ts` · sin tarifa vigente no se cierra |
| Dos supervisores cierran el mismo pallet a la vez | El primero lo logra; el segundo ve "Este pallet ya fue cerrado" | `e2e/pallets.spec.ts` · si dos supervisores cierran a la vez |
| Hay un error en un pallet cerrado | Se anula con motivo obligatorio y se crea otro | `e2e/pallets.spec.ts` · anular exige motivo; `src/lib/estados.test.ts` |
| Se intenta anular un pallet despachado | Se rechaza: no aparece la acción y el servidor tampoco la acepta | `e2e/pallets.spec.ts` · pasa de creado a despachado; `src/lib/estados.test.ts` · no se puede anular un pallet despachado |
| El QR apunta a un pallet inexistente | Página "Pallet no encontrado" | `e2e/reportes.spec.ts` · un QR de un pallet que no existe |

## Pago y reportes

| Situación | Qué pasa | Comprobado en |
| --- | --- | --- |
| Cambia la tarifa a mitad de temporada | Los pallets cerrados conservan su tarifa anterior | `e2e/situaciones.spec.ts` · un cambio de tarifa no altera lo ya cerrado; `src/lib/pago.test.ts` |
| Se anula un pallet cerrado | Deja de sumar en producción y pago | `src/lib/pago.test.ts` · si uno se anula, el pago baja a $10.000; `src/lib/produccion.test.ts` |
| Reporte sin datos en el rango | Mensaje "Sin producción en estas fechas" y descarga desactivada | `e2e/reportes.spec.ts` · rango sin datos |
| Fecha inicial posterior a la final | Error en el campo y no se consulta | `e2e/reportes.spec.ts` · fecha inicial posterior a la final; `src/lib/produccion.test.ts` |
| Supervisor exporta a Excel | El archivo no incluye tarifas ni pagos | `e2e/reportes.spec.ts` · el Excel del supervisor no incluye tarifas ni pagos |

## Resultados esperados

| Resultado | Cómo se comprueba |
| --- | --- |
| El demo abre sin instalar nada y tiene un usuario de prueba por rol | Demo publicado en Vercel; usuarios en el README y en la pantalla de login |
| Un pallet completa su recorrido en menos de 2 minutos | El test del recorrido completo (crear, corregir, cerrar, despachar) termina en unos 3 segundos |
| Ningún trabajador puede ver la producción o el pago de otro | `e2e/pallets.spec.ts` · crea pallets solo a su nombre y no ve los de otros; `e2e/reportes.spec.ts` · el trabajador no puede descargar el Excel |
| Los totales del panel, la ficha del trabajador y el Excel coinciden | `e2e/reportes.spec.ts` · los totales del panel, del reporte y del Excel coinciden |
| Las pantallas del trabajador se usan bien en un celular de 375 px | Todos los tests end-to-end corren a 375 px; `e2e/situaciones.spec.ts` · sin desplazamiento horizontal |
| Un clon nuevo del repositorio funciona siguiendo solo el README | El job `e2e` de GitHub Actions parte de un clon limpio: instala, migra una base vacía, carga el seed, compila y prueba |
