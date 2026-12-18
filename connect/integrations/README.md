# WhatsApp Business Platform — adaptador preparado, no activado

APEL Connect empleará **WhatsApp Cloud API oficial de Meta**, sin necesidad de contratar un chatbot de pago. El adaptador de servidor en `whatsapp.mjs` prepara plantillas, realiza envíos autorizados y verifica challenges y firmas de webhooks. Actualmente no hay ni habrá comunicaciones reales desde la demo.

## Qué necesita proporcionar APEL al contratar el sistema

1. **Cuenta empresarial de Meta** y acceso autorizado al producto WhatsApp Business Platform.
2. **Cuenta de WhatsApp Business Platform** y **número autorizado** verificado para Cloud API (número legible e ID de número de teléfono no son lo mismo).
3. **App de Meta** y token de acceso de usuario de sistema con los permisos requeridos, así como `App Secret`. Todo se guarda exclusivamente como secretos del backend.
4. **Plantillas aprobadas por Meta** para confirmación y recordatorios, en los idiomas deseados.
5. **Webhook HTTPS** para eventos de entrega y respuestas; verificar challenge y la firma de todos los POST.
6. **Consentimiento válido** y demostrable del paciente para comunicaciones, además de reglas de bajas/revocación.
7. Facturación y tarifas vigentes de Meta acordadas por la clínica; pueden existir cargos por mensajes.

Por tanto, **no basta introducir el número de teléfono**. No solicitar ni compartir tokens mediante GitHub o en un frontend público.

## Variables de entorno del servidor (nunca GitHub Pages)

```dotenv
# Son NOMBRES DE VARIABLES, no valores reales. No completar ni publicar secretos.
APEL_WA_ENABLED=false
APEL_WA_GRAPH_VERSION=
APEL_WA_PHONE_NUMBER_ID=
APEL_WA_ACCESS_TOKEN=
APEL_WA_APP_SECRET=
APEL_WA_WEBHOOK_VERIFY_TOKEN=
APEL_WA_TEMPLATE_CONFIRMATION=
APEL_WA_TEMPLATE_REMINDER=
APEL_WA_LANGUAGE=es
```

El nombre, orden y número de parámetros de cada plantilla deben coincidir con la versión aprobada por Meta. El adaptador no usa el campo `phone_number` como identificador de endpoint; requiere `phone_number_id` de Meta. Tampoco crea un canal para mensajes entrantes sin desplegar y autorizar el webhook.

## Respuestas entrantes (todavía sin webhook desplegado)

`incoming.mjs` interpreta respuestas de los botones de Meta sin almacenar texto libre ni modificar la base de datos. Acepta identificadores de acción `apel_confirm`, `apel_change` y `apel_cancel_request`. Exige que el servidor compare el número verificado y el ID del mensaje saliente con la cita vigente antes de cualquier acción. **Una solicitud de cancelación o cambio debe ser resuelta con un procedimiento autorizado**, no con una frase de texto libre que pudiera confundirse con otra cita.

El procesamiento real requiere un webhook HTTPS con firma válida, detección de duplicados, correlación por mensaje y transacciones en la agenda autoritativa. Ningún mensaje recibido será procesado por el preview.

## Flujo operacional previsto

`Reserva validada en agenda` → `Job único de confirmación` → `Verificación de consentimiento y cita vigente` → `Plantilla aprobada` → `Cloud API` → `Webhook de entrega`.

Para un recordatorio: el servidor programa un job en la ventana aprobada por la clínica, verifica de nuevo estado y consentimiento justo antes de enviarlo, y cancela el trabajo si la reserva cambió. En el módulo `message_jobs` existe control de revisión por cita y clave única por tipo de mensaje. El adaptador acepta `fetchImpl` inyectado para testearlo sin enviar comunicaciones reales.

## Fuentes de integración

- Documentación de WhatsApp Cloud API publicada por Meta: https://www.postman.com/meta/whatsapp-business-platform/collection/wlk6lh4/whatsapp-cloud-api
- Guía Meta sobre incorporación a la plataforma: https://whatsappbusiness.com/wp-content/uploads/2026/04/Onboarding-to-the-WhatsApp-Business-Platform.pdf

**Criterio de aceptación para activar:** solo después de disponer de agenda real verificada y backend autorizado, pruebas de seguridad, plantillas aprobadas, credenciales correctas y consentimiento. La demo permanecerá desconectada de WhatsApp.
