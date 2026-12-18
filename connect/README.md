# APEL Connect — demo v0.1

Vista independiente de revisión alojada en /connect/, sin modificar las páginas de Dental u Ortodoncia. No es un sistema de producción, no recibe datos personales, no contacta a pacientes ni automatiza envíos externos. La demo usa exclusivamente cuatro identidades y equipos ficticios. El estado se conserva en localStorage del navegador; no se sincroniza entre dispositivos. No existe autenticación de recepción porque no se manejan datos reales.

## Alcance funcional implementado
- Dos unidades de atención, con navegación y enlaces al contenido del portal existente.
- Asistente guiado, sin IA ni texto libre; selección de fecha y hora concretas en una agenda ficticia, con asignación automática a un equipo libre y consentimiento simulado.
- Recepción: lista, filtros, agenda semanal, detalle, duración, asignación a equipo de prueba, detección de solapamiento, confirmación, cancelación, cambio, atendida y no asistencia.
- Reprogramación directa del paciente entre horas libres de la demo, sin intercambios con recepción; el cambio anterior solo se sustituye al seleccionar una nueva hora.
- Mensajería simulada con validación de consentimiento, deduplicación por cita, tipo y fecha/hora, sin API real ni conexión a un teléfono.
- Persistencia local, restablecimiento de datos de prueba, modo responsive y fuentes/imágenes existentes.

## Actualización del flujo de horas exactas (18/12/2026)

La selección `Mañana / Tarde` resultaba insuficiente para reducir llamadas. La demo ahora muestra **horas concretas** de un calendario de ejemplo y evita reservar un recurso ocupado. El paciente puede cambiar por sí mismo a otro horario de prueba. Recepción puede introducir citas mediante `Registrar cita`, indicando **origen (teléfono, WhatsApp o presencial)**, unidad, motivo, paciente ficticio, día y hora. Ambas vías ocupan franjas en la misma agenda simulada.

Las horas 08:00–18:00 y los equipos O-1/O-2/D-1/D-2 son **ficticios**, no horarios confirmados de APEL. Tampoco hay sincronización entre navegadores: `localStorage` es un simulador, no una base de datos clínica. **Modelo aprobado de propuesta:** APEL Connect sustituirá el método manual como agenda oficial. Recepción anotará aquí las citas telefónicas y las recibidas por WhatsApp; el paciente reservará desde el website. La disponibilidad se calculará en una sola base de datos. Durante la transición deberán trasladarse o bloquearse las citas futuras ya existentes antes de ofrecer horas por internet.

## Preparación de producción independiente

- `backend/schema.sql`: diseño de base de datos privada con recursos, servicios, calendarios, restricciones transaccionales anti-solapamiento, usuarios autorizados y cola de mensajes. **No desplegado.**
- `backend/README.md`: contrato de API seguro y requisitos para preparar una agenda de producción.
- `integrations/whatsapp.mjs`: adaptador de servidor para Cloud API con validación de plantillas, endpoint y webhooks firmados.
- `integrations/README.md`: onboarding de Meta, secretos requeridos y controles antes de enviar.
- `tests/whatsapp.test.mjs`: pruebas con HTTP simulado (sin enviar mensajes). Todas las pruebas siguen la regla de no activar comunicaciones reales.
- `integrations/reminders.mjs`: planificación temporal de confirmación/recordatorio y control de caducidad, consentimiento y versión; no contiene un trabajador desplegado.
- `tests/reminders.test.mjs`: verificación de cancelación, cambio de hora, no duplicación por versión y ausencia de consentimiento.

No se ha utilizado ninguna instancia Supabase de otros proyectos ni se han solicitado gastos. Para dar el salto a citas reales faltan agenda autoritativa, hosting/backend aislado, acceso seguro de recepción, configuración y validación de la clínica. Para WhatsApp, además de un número autorizado, Meta requiere identificadores, cuenta, token y plantillas aprobadas.


## Gestión de disponibilidad en recepción (18/12/2026)

La pestaña **Disponibilidad** permite configurar para cada portal (Ortodoncia y Dental) el horario de cada día de la semana, su apertura/cierre y una pausa opcional. También permite bloquear un horario para toda la unidad o un equipo de prueba, y retirarlo. **Los valores precargados son ilustrativos, no son horarios de APEL.**

Los pacientes y recepción comparten las mismas reglas en el navegador:

- Un día cerrado no presenta horas disponibles.
- Una pausa elimina las franjas afectadas, sin reservar sobre ella.
- Un bloqueo manual elimina las horas afectadas del equipo correspondiente.
- No se permite añadir un bloqueo sobre citas existentes, ni cambiar un horario semanal dejando fuera citas futuras programadas.
- Las citas telefónicas registradas en recepción ocupan las mismas horas que las citas solicitadas por el paciente.
- Para citas el mismo día, recepción no muestra horas ya transcurridas en El Salvador.
- El formulario de reservas preselecciona el siguiente día habilitado, sin atribuir esos horarios a APEL.

La configuración, bloqueos y citas **solo se guardan en localStorage**; no hay sincronización entre dispositivos ni una capa de seguridad apta para pacientes reales. Esta fase valida el comportamiento esperado de la futura agenda oficial, pero no sustituye todavía a la gestión clínica real.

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
APEL Connect se propone como nueva fuente única de reservas, sustituyendo el método manual anterior. Preparar backend administrado separado del proyecto TLG, con autenticación de recepción, roles, permisos restringidos, auditoría, copias, protección y política de retención. Base conceptual: units, staff, availability, requests, appointments, contact_preferences, message_jobs, message_events. Zona America/El_Salvador y tiempos persistidos en UTC; exclusión de solapamiento transaccional sobre equipo/agenda, no únicamente frontend. Solicitudes públicas vía endpoint autenticado/limitado, sin acceso directo a tablas de pacientes, validación y protección antiabuso. Nunca almacenar diagnósticos, tratamientos clínicos detallados ni claves API en el navegador o repositorio público. Acceso privado separado para recepción. Eliminación/retención y gestión de incidentes según política validada por APEL.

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
