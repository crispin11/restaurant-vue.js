Adaptación a documentación de API del 14/12/2026. No se modificó backend.
Cambios: ImprimirCuenta, PedidoDetalle, CobrarPedido, Impresoras, TiemposAtencion, Dashboard, MapaMesas, Categorias, Productos, Etiquetas.
Impresión sin consulta administrativa de impresoras, subcuentaId, trabajos múltiples, contador y última fecha reales. Configurar paraCuentas en SAT Q23T existente.
Asignaciones nuevas por PUT separado; edición de asignaciones existentes bloqueada porque GET no devuelve propias. Alta y asignación son dos operaciones no atómicas; si falla PUT comprobar registro antes de repetir. Herencia administrativa no verificable.
Pruebas existentes mock, impresion, reportes aprobadas; no cubren nuevos contratos. Build bloqueado por dependencias no disponibles en caché. Pendiente HTTP real, diseño móvil y hardware; mock no actualizado a todos los contratos nuevos. Reordenamiento no atómico.
