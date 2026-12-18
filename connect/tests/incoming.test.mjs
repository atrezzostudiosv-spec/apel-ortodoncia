import test from "node:test";
import assert from "node:assert/strict";
import {extractInboundMessages,canApplyInboundAction} from "../integrations/incoming.mjs";
const sample={object:"whatsapp_business_account",entry:[{changes:[{value:{messages:[
 {id:"wamid.one",from:"50377770000",timestamp:"1797590000",
  interactive:{type:"button_reply",button_reply:{id:"apel_confirm"}},
  context:{id:"wamid.outbound"}}
]}}]}]};
test("lee únicamente datos mínimos de las respuestas firmadas por la capa servidor",()=>{
 const messages=extractInboundMessages(sample);
 assert.equal(messages.length,1);
 assert.deepEqual(messages[0],{messageId:"wamid.one",from:"50377770000",
  action:"confirm",timestamp:"1797590000",contextMessageId:"wamid.outbound"});
 assert.deepEqual(extractInboundMessages({object:"otro",entry:[]}),[]);
});
test("no cambia reservas de otro teléfono ni de otro mensaje saliente",()=>{
 const msg=extractInboundMessages(sample)[0];
 const booking={phone_e164:"+50377770000",status:"scheduled"};
 assert.equal(canApplyInboundAction(msg,booking,{sentContextId:"wamid.outbound"}),true);
 assert.equal(canApplyInboundAction(msg,{...booking,phone_e164:"+50311110000"},{sentContextId:"wamid.outbound"}),false);
 assert.equal(canApplyInboundAction(msg,{...booking,status:"cancelled"},{sentContextId:"wamid.outbound"}),false);
 assert.equal(canApplyInboundAction(msg,booking,{sentContextId:"wamid.other"}),false);
});
test("los textos abiertos no disparan automáticamente cambios de citas",()=>{
 const copy=structuredClone(sample);
 copy.entry[0].changes[0].value.messages[0].interactive=undefined;
 copy.entry[0].changes[0].value.messages[0].text={body:"cancela la cita"};
 const msg=extractInboundMessages(copy)[0];
 assert.equal(msg.action,"requires_reception");
 assert.equal(canApplyInboundAction(msg,{phone_e164:"+50377770000",status:"scheduled"},{sentContextId:"wamid.outbound"}),false);
});
