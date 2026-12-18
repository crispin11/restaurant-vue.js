# Mar Azul — etapa 4: Inicio, reportes y teléfonos
Actualización incremental de mar-azul-etapa-3.zip. Vue 3, Vite, Tailwind 4, Pinia y Axios. Mantiene login, mozos, carta, mesas, pedidos y cobros.

## Ejecutar
1. `npm install`
2. Copiar `.env.example` a `.env`. Para backend real: `VITE_USE_MOCK=false` y `VITE_API_URL=https://TU-DOMINIO/api` (reemplazar por URL real del VPS). Permitir el origen del frontend en CORS. Usar HTTPS.
3. `npm run dev` para desarrollo; `npm run build` para despliegue.
El JWT permanece en memoria. No se configura el agente ni su clave en variables VITE_.

## Impresión
- Confirmar pedido registra y encola en una sola llamada. Guardar sin enviar crea un borrador. Confirmar un borrador existente usa el endpoint de envío; nunca lo recrea.
- La confirmación indica envío a cocina, no impresión física. Cada trabajo muestra estado; consulta cada 2 s hasta 30 s y se cancela al salir. Reintento individual únicamente por acción explícita.
- El banner consulta el estado cada 15 s. El contrato público no identifica la impresora principal. Si se conoce por la lista administrativa, se usa esa impresora; de lo contrario, se avisa conservadoramente ante cualquier impresora sin conexión. Para precisión, agregar `esPredeterminada` a cada impresora del estado global (o un ID de predeterminada) en el backend y acordar su contrato.
- El administrador puede crear agentes, regenerar clave (solo se muestra en memoria en el modal), verificar, probar, consultar historial y reintentar trabajos. La prueba/verificación consulta cada 1 s hasta 15 s. No hay impresión directa del navegador.
- La clave debe configurarse en el agente instalado en la PC, no en el frontend. El agente y la SAT Q23T deben estar en la red local adecuada. No se incluye instalador del agente.
- Si la API no responde a una mutación, comprueba el estado antes de repetirla. No se añaden reintentos automáticos de POST.

## Demo y pruebas
`VITE_USE_MOCK=true` (reiniciar Vite). Usuarios admin@demo.test y mesero@demo.test, contraseña demo1234.
El banner de demo contiene dos casillas: simular agente desconectado y simular error de impresión. Los trabajos avanzan de PENDIENTE a IMPRIMIENDO y a IMPRESO en aproximadamente unos segundos cuando se consultan. Los datos se reinician al recargar; la simulación no realiza conexiones ni pagos reales y no replica toda la gestión interna de cantidades/trabajos del backend.
`npm run test:mock` y `npm run test:impresion`.
Prueba manual: confirmar pedido, ver estados, activar error, generar otro pedido, desactivar error y reintentar. Simular desconexión, verificar aviso global, reconectar y consultar detalle. Como admin probar impresora, verificar, consultar historial y crear/regenerar agente.
No se pudo compilar Vue en el entorno de entrega porque las dependencias npm no estaban disponibles. Verificar `npm run build` localmente y probar contra el VPS/agente real.


## Inicio y reportes
- ADMIN: `/inicio` (la URL anterior `/dashboard` queda como alias), `/reportes/ventas`; MESERO: `/mesas`, con accesos táctiles inferiores a mesas, nuevo pedido y mis pedidos. Ambas rutas analíticas requieren ADMIN. Se conservan los demás módulos.
- El dashboard consulta cada 60 s mientras la pestaña está visible. Los filtros del reporte están en la URL; se cancelan solicitudes anteriores al cambiar periodo. Los detalles se paginan de forma independiente. El botón Imprimir/PDF solo imprime el reporte visible (no comandas); incluye las páginas de detalle visibles y las anulaciones si la sección está abierta.
- El contrato principal de ventas admite `desde` y `hasta`. Los tres endpoints de detalle/anulaciones/exportación no los enumeran: se envían también para periodo personalizado, como supuesto de integración pendiente de confirmar con NestJS. Si no los admite, debe acordarse esa parte del contrato antes de habilitar ese flujo en producción. No se inventan variaciones para ítems, promedio diario ni anulaciones: la API no las entrega.
- Fechas de calendario y horas se formatean en America/Lima. Las fechas de navegación usan operaciones UTC sobre fechas civiles, no la zona del navegador. La etiqueta del periodo se toma del servidor.
- En móvil, carta y carrito alternan en dos pestañas y se muestra un acceso fijo al total. Se conservan dos columnas para pantallas grandes. Los botones táctiles tienen mínimo 44 px y las tablas disponen de desplazamiento independiente. Probar manualmente a 320/360/390/430 px y escritorio.
- En modo demo se agregan aproximadamente siete meses de pedidos históricos sintéticos, vinculados a los pedidos consultables. Los nuevos pedidos cobrados actualizan el resumen. La exportación mock produce CSV y XLSX locales; en producción se descarga el archivo del backend con JWT. Los datos simulados se reinician al recargar.
- Pruebas: `npm run test:reportes`, `npm run test:mock`, `npm run test:impresion`. Las pruebas del reporte comprueban zona Lima, roles, periodos, totales, exportaciones y cancelación. Verificar compilación Vue, navegación real, diseño en teléfono, impresión A4 y respuesta de las APIs del VPS localmente; no se dispuso de dependencias npm en el entorno.
