# Backend de producción — contrato pendiente de despliegue

**Estado:** código preparatorio; NO está conectado a la demo ni desplegado en ningún proyecto Supabase. Los proyectos ya existentes de ATREZZO Sales Desk y otros clientes no deben tocarse.

## Arquitectura

- Datos en un proyecto Supabase EXCLUSIVO de APEL, distinto del website estático y de clientes ajenos.
- `schema.sql`: esquema privado no expuesto vía Data API, RLS en todas las tablas, reservas con exclusión transaccional de solapamiento (`btree_gist`), equipos, servicios, horario, cierres, accesos, eventos y cola de mensajes.
- API del servidor: consultar disponibilidad verificada; crear cita atómicamente (UUID de idempotencia); consultar/cambiar/cancelar mediante enlace de un solo uso con caducidad; administración solo para personal identificado; envío de WhatsApp mediante adaptador servidor.
- Recepción: acceso con identidad de Supabase Auth y autorización independiente por unidad; ninguna cuenta de paciente permite leer otras citas.
- Reservas: ingreso tanto desde la web como desde recepción (origen: teléfono, WhatsApp, presencial), con la misma validación de disponibilidad; determinar duración real a partir del servicio; generar franjas por cada profesional/equipo autorizado y sus horarios; excluir vacaciones, bloqueos y citas existentes; validar otra vez al confirmar en DB; devolver 409 si la franja se ocupa simultáneamente.
- Calendario: una sola fuente de verdad. APEL Connect será la agenda oficial propuesta: inventariar y migrar los compromisos de la agenda anterior antes del lanzamiento. Tras la fecha de cambio, recepción registrará en APEL Connect las citas por teléfono/WhatsApp y se evitará una segunda agenda paralela.
- Zona horaria: `America/El_Salvador` para interacción; `timestamptz` UTC para almacenamiento. Mostrar horas explícitas por portal.
- Privacidad: minimizar datos; no recibir diagnósticos ni notas clínicas; consentimiento comprobable, revocable y separado; política de retención y respuesta a solicitudes de supresión con la clínica.
- Mensajería: jobs ligados a `appointment_revision`; si se modifica/cancela una cita invalidar jobs anteriores; antes de cada envío verificar vigencia y consentimiento. Dedupe en base de datos. Webhook firmado y guardado sin payload completo.

## API propuesta

Estas rutas se implementan en un backend protegido (no en GitHub Pages):

| Ruta | Acceso | Resultado |
| --- | --- | --- |
| `GET /slots?unit=...&service=...&date=YYYY-MM-DD` | público limitado | horas verificadas, con capacidad disponible |
| `POST /bookings` | público protegido / CAPTCHA | reserva atómica con clave de idempotencia |
| `GET /bookings/:id` | paciente verificado / recepcionista autorizado | detalle mínimo |
| `POST /bookings/:id/reschedule` | paciente verificado / recepción | nueva franja con exclusión transaccional |
| `POST /bookings/:id/cancel` | paciente verificado / recepción | cancela y desactiva avisos |
| `GET /admin/bookings` | Auth + permisos APEL | agenda interna por unidad |
| `POST /admin/bookings/:id/status` | Auth + permisos APEL | confirmación y otros cambios de estado |
| `GET /webhooks/meta` | token de verificación | challenge Meta |
| `POST /webhooks/meta` | HMAC Meta válido | eventos entrantes deduplicados |

## Implementación para aceptar pacientes reales

1. Confirmar con APEL los horarios, recursos, duraciones, días sin atención y las citas futuras pendientes para migrarlas o bloquearlas. La fecha de puesta en marcha sustituirá la agenda anterior.
2. Elegir/crear proyecto Supabase independiente con aprobación de organización y coste. No crear uno en la infraestructura comercial de ATREZZO.
3. Revisar/aplicar `schema.sql`, configurar políticas y permisos del backend y ejecutar auditorías de seguridad.
4. Implementar los endpoints sobre la agenda autoritativa; desplegar autentificación, límites de tasa, protección antiabuso, monitoreo, copias de seguridad y logs sin datos sensibles.
5. Conectar `app.js` a los endpoints de producción solamente después de pruebas funcionales y revisión de seguridad. Las horas y pacientes ficticios deben desaparecer de producción.
6. Activar WhatsApp mediante el procedimiento en `../integrations/README.md`, después de confirmar el consentimiento del paciente y el método de gestión de números.

**No desplegar** esta base de datos como si fuera un sistema clínico final: contiene un esquema base sin funciones de reserva, autenticación desplegada, retención aprobada ni controles regulatorios verificados.
