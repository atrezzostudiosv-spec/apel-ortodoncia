/**
 * APEL Connect — parser de respuestas de WhatsApp Cloud API.
 * No modifica citas, no contiene tokens ni realiza operaciones de red.
 * El endpoint servidor DEBE verificar HMAC antes de llamarlo.
 *
 * Para cualquier actualización real se requiere, además:
 * - resolución unívoca de cita por número verificado y ventana temporal
 * - vínculo de la respuesta con el mensaje saliente y revisión de cita
 * - autorización de política de APEL y transacción en base de datos
 */
const INTENTS = new Map([
 ["apel_confirm","confirm"],
 ["apel_change","request_reschedule"],
 ["apel_cancel_request","request_cancel"]
]);
export function extractInboundMessages(body){
 if(!body||body.object!=="whatsapp_business_account"||!Array.isArray(body.entry))return [];
 const output=[];
 for(const entry of body.entry){
   for(const change of Array.isArray(entry.changes)?entry.changes:[]){
     const value=change.value;
     if(!value||!Array.isArray(value.messages))continue;
     for(const m of value.messages){
       if(!m||typeof m.id!=="string"||typeof m.from!=="string"||
          !/^[1-9][0-9]{7,14}$/.test(m.from))continue;
       const replyId=m.interactive?.button_reply?.id||m.button?.payload||"";
       const action=INTENTS.get(replyId)||"requires_reception";
       output.push({
         messageId:m.id,from:m.from,action,
         timestamp:typeof m.timestamp==="string"?m.timestamp:null,
         contextMessageId:typeof m.context?.id==="string"?m.context.id:null
       });
     }
   }
 }
 return output;
}
export function canApplyInboundAction(inbound,booking,{sentContextId}={}){
 if(!inbound||!booking||!sentContextId||
    inbound.contextMessageId!==sentContextId||
    typeof booking.phone_e164!=="string"||
    booking.phone_e164.slice(1)!==inbound.from||
    !["scheduled","confirmed"].includes(booking.status))return false;
 return ["confirm","request_reschedule","request_cancel"].includes(inbound.action);
}
