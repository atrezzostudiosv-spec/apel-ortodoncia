import test from "node:test";
import assert from "node:assert/strict";
import {
 buildTemplatePayload,sendTemplate,verifyChallenge,verifyWebhookSignature
} from "../integrations/whatsapp.mjs";

test("mensaje de plantilla solo con número internacional y contenido mínimo",()=>{
 const payload=buildTemplatePayload({recipient:"50377770000",templateName:"apel_cita_recordatorio",parameters:["20/12/2026","10:30"]});
 assert.equal(payload.messaging_product,"whatsapp");
 assert.equal(payload.type,"template");
 assert.equal(payload.to,"50377770000");
 assert.equal(payload.template.name,"apel_cita_recordatorio");
 assert.equal(payload.template.components[0].parameters.length,2);
 assert.throws(()=>buildTemplatePayload({recipient:"+503 7777 0000",templateName:"apel_cita_recordatorio"}));
 assert.throws(()=>buildTemplatePayload({recipient:"50377770000",templateName:"Bad-Name"}));
});

test("sin credenciales no ejecuta envíos; con mock HTTP no usa red real", async()=>{
 let calls=0;
 const send=()=>sendTemplate({recipient:"50377770000",templateName:"apel_cita_confirmacion",phoneNumberId:"123456",
  accessToken:"abcdefghijklmnopqrstuvwxyz",graphVersion:"v27.0",
  fetchImpl:async(url,request)=>{
    calls++;
    assert.match(url,/\/v27\.0\/123456\/messages$/);
    assert.equal(request.method,"POST");
    assert.equal(JSON.parse(request.body).template.name,"apel_cita_confirmacion");
    return {ok:true,json:async()=>({messages:[{id:"fake"}]})};
  }});
 await assert.rejects(()=>sendTemplate({recipient:"50377770000",templateName:"apel_cita_confirmacion",
   graphVersion:"v27.0",phoneNumberId:"123456",accessToken:""}),/incompleta/);
 assert.equal(calls,0);
 const result=await send();
 assert.equal(calls,1);
 assert.equal(result.messages[0].id,"fake");
});

test("challenge y firma webhook requieren autorización",async()=>{
 const token="test-verify-token-long";
 assert.equal(verifyChallenge({mode:"subscribe",verifyToken:token,challenge:"123456"},token),"123456");
 assert.equal(verifyChallenge({mode:"subscribe",verifyToken:"otro",challenge:"123456"},token),null);
 const secret="test-app-secret-long";
 const payload='{"object":"whatsapp_business_account"}';
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),
   {name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const mac=new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(payload)));
 const signature="sha256="+Array.from(mac,b=>b.toString(16).padStart(2,"0")).join("");
 assert.equal(await verifyWebhookSignature(payload,signature,secret),true);
 assert.equal(await verifyWebhookSignature(payload+" ",signature,secret),false);
});
