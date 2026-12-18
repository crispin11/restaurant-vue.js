# Etapa 5 — integración preliminar

Instalar con `npm install`, configurar `.env` con `VITE_USE_MOCK=false`, ejecutar `npm run dev` y `npm run build`.

Contrato pendiente de confirmar con el backend real (no incluido): GET/POST /etiquetas-observacion y PATCH /etiquetas-observacion/:id; etiquetaIds en categorías, productos e ítems; etiquetasDisponibles y etiquetasPropias; usarParaCuentas en impresoras (unicidad atómica en servidor); POST imprimir-cuenta con impresoraId, copias, cuentaNumero o todasLasSubcuentas; respuesta trabajoIds; cuentaImpresaVeces y ultimaCuentaImpresaEn; tiemposAtencion con segundosPromedio, segundosMinimo, segundosMaximo. El acceso a impresoras y trabajos debe estar autorizado para MESERO sin conceder permisos administrativos. No se modificó el backend ni el mock para estos contratos.

Pruebas manuales: abrir mesa, esperar 30 s, ocultar pestaña y volver; cerrar pedido y verificar total fijo. Crear etiquetas exclusivas, asignarlas a producto, seleccionar dos del mismo grupo, guardar y verificar corrección en cocina. Abrir pre-cuenta, elegir subcuenta/copias, confirmar, verificar trabajo y simular fallo antes de reintentar. Comprobar permisos y tablet en ambas orientaciones. No usar en producción antes de validar contratos.

Limitaciones: dashboard conserva período de hoy; orden por valor numérico (las flechas no intercambian posiciones de forma atómica); contador de impresiones depende de datos del pedido y su recarga; no se ha probado compilación ni interfaz real. El cronómetro usa duración del servidor y reloj monotónico local; no estima latencia de red. Los tests existentes de mock, impresión y reportes pasaron, pero no cubren los nuevos contratos.
