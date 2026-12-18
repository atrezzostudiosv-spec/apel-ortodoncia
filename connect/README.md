# APEL Connect — demo v0.1

Vista independiente de revisión alojada en /connect/, sin modificar las páginas de Dental u Ortodoncia. No es un sistema de producción, no recibe datos personales, no contacta a pacientes ni automatiza envíos externos. La demo usa exclusivamente cuatro identidades y equipos ficticios. El estado se conserva en localStorage del navegador; no se sincroniza entre dispositivos. No existe autenticación de recepción porque no se manejan datos reales.

## Alcance funcional implementado
- Dos unidades de atención, con navegación y enlaces al contenido del portal existente.
- Asistente guiado, sin IA ni texto libre; solicitud de cita con fecha preferida, tipo de consulta y consentimiento simulado.
- Recepción: lista, filtros, agenda semanal, detalle, duración, asignación a equipo de prueba, detección de solapamiento, confirmación, cancelación, cambio, atendida y no asistencia.
- Mensajería simulada con validación de consentimiento, deduplicación por cita, tipo y fecha/hora, sin API real ni conexión a un teléfono.
- Persistencia local, restablecimiento de datos de prueba, modo responsive y fuentes/imágenes existentes.

## Datos de origen y pendientes de validación
El prototipo utiliza los nombres y recursos gráficos de las páginas existentes del repositorio:
- /ortodoncia/index.html y /ortodoncia/tratamientos/
- /dental/index.html y /dental/tratamientos/
- /ortodoncia/contacto/ y /dental/contacto/
- /ortodoncia/pacientes/preguntas-frecuentes/
El propio portal indica que los horarios y teléfonos históricos están pendientes de validación; además existen horarios/direcciones diferentes entre unidades. Se enlaza a los contactos sin asumir que una dirección o número es válido para ambas. No se muestran precios, promesas clínicas ni recomendaciones médicas. Las listas de motivos son categorías de navegación, no afirmaciones de disponibilidad ni indicaciones clínicas.

## Decisión pendiente antes de producción
Confirmar con recepción:
1. Software de agenda actual, exportaciones/API disponibles, responsables de agenda y reglas por unidad/especialista.
2. Teléfono oficial de WhatsApp Business, propiedad de la cuenta Meta, posibilidad de integración y autorización de la clínica.
3. Horarios, duración y bloqueos reales, tiempo entre pacientes, festivos; proceso para solicitudes, reprogramación y cancelación.
4. Volumen mensual y tipos de recordatorio; consentimiento y tratamiento de datos revisados por la clínica.
5. Idiomas: esta demostración está en ES, EN/DE se implementarán a partir del flujo validado.
6. Presupuesto de operación y responsable del mantenimiento.

## Arquitectura recomendada tras la validación
Si existe agenda con API, usarla como fuente autorizada en lugar de duplicar reservas. Si no existe, valorar backend administrado separado del proyecto TLG, con autenticación de recepción, roles, permisos restringidos, auditoría, copias, protección y política de retención. Base conceptual: units, staff, availability, requests, appointments, contact_preferences, message_jobs, message_events. Zona America/El_Salvador y tiempos persistidos en UTC; exclusión de solapamiento transaccional sobre equipo/agenda, no únicamente frontend. Solicitudes públicas vía endpoint autenticado/limitado, sin acceso directo a tablas de pacientes, validación y protección antiabuso. Nunca almacenar diagnósticos, tratamientos clínicos detallados ni claves API en el navegador o repositorio público. Acceso privado separado para recepción. Eliminación/retención y gestión de incidentes según política validada por APEL.

Adaptador WhatsApp oficial solo tras autorización: secretos en servidor, consentimiento verificable y revocable, plantillas aprobadas, mensajes mínimos, validación de webhooks, idempotencia, registro de entrega y reintentos controlados. La programación de recordatorio (p.ej. 24 h antes) debe reevaluar cita activa, consentimiento y fecha antes de ejecutar; al cancelar o reprogramar se invalidan trabajos anteriores. Simulación local no equivale a automatización ni entrega real. Las tarifas deben comprobarse en el momento de activación. No contratar IA por defecto.

En producción, respuestas administrativas de contenido oficial, escalado a recepción y medidas de privacidad. Antes de activar con pacientes reales: prueba con cuentas autorizadas, validación jurídica y de seguridad, pruebas de aceptación, recuperación de respaldo, validación de proveedor y costes.

## Estructura técnica (refactor 18/12/2026)

- `index.html`: estructura y señalización explícita de entorno de pruebas.
- `styles.css`: estilos extraídos; no se ha modificado el website principal.
- `app.js`: controlador de interfaz con importación de reglas de negocio.
- `core.mjs`: funciones puras para horarios, colisiones, estados de cita, consentimiento y deduplicación de mensajes.
- `tests/core.test.mjs`: 6 pruebas unitarias de reglas de cita y mensajería simulada.
- `tests/structure.test.mjs`: 3 pruebas de estructura, seguridad de demostración y recursos.
- `.github/workflows/apel-connect-checks.yml`: comprobación automática de sintaxis y pruebas en cambios de /connect/.

Para ejecutar los tests desde la raíz del repositorio (Node.js 20+):

```bash
node --test connect/tests/*.test.mjs
```

La vista de paciente ahora filtra las citas ficticias por identidad de demostración elegida. **Esto no es autenticación**, ni autoriza a reutilizar el panel con datos reales: todo el entorno sigue siendo público y local. El flujo administrativo opera únicamente sobre `localStorage` y los recordatorios se simulan manualmente. Antes de recibir datos reales es obligatoria una revisión de permisos, arquitectura y protección de datos.

## Preview
Abrir /connect/ en el GitHub Pages de APEL. Puede cambiar entre vistas sin otra cuenta. El botón restablecer demo borra exclusivamente las citas ficticias de este navegador.
