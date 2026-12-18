# Corrección etapa 5
- Nuevo pedido: iniciar sesión de registro, conservar ID y borrador en sessionStorage por usuario, cancelar al salir explícitamente, guardar con registroId. Ante respuesta incierta bloquear reenvío y consultar historial; la coincidencia por fecha y mesa requiere confirmación humana (el contrato no expone registroId en GET). Si no hay coincidencia, no se desbloquea automáticamente.
- Historial y detalle: duración fija. Mapa sin cronómetros. Reportes y dashboard: tiemposRegistro.
- Se mantienen etiquetas y pre-cuentas. Asignaciones existentes de etiquetas siguen limitadas por GET del backend.
- Corregido else de Categorias.vue; override Rollup WASM incluido.
- Pruebas: iniciar pedido, recargar (misma pestaña, volver a iniciar sesión si corresponde), confirmar, comprobar duración del servidor, editar adicionales, cancelar, simular pérdida de respuesta, consultar historial, verificar reportes por período y pre-cuenta.
- El reloj usa diferencia de timestamps del servidor y tiempo local transcurrido; un cambio manual del reloj del dispositivo puede alterar la estimación, no la medición oficial. No se probó HTTP real, build Vue ni impresora física. Mock anterior no implementa las nuevas sesiones.
