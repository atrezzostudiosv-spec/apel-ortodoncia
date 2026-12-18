/**
 * APEL Connect — ADAPTADOR SERVIDOR para WhatsApp Business Platform.
 * IMPORTANTE: No importar este módulo desde /connect/app.js ni servir secretos
 * como variables públicas. Se ejecuta exclusivamente en un backend protegido.
 *
 * Sin configuraciones/credenciales reales, NO realiza envíos.
 */
const encoder = new TextEncoder();
const PHONE = /^[1-9][0-9]{7,14}$/;
const ID = /^[0-9]{3,30}$/;
const VERSION = /^v[0-9]{1,3}\.[0-9]{1,2}$/;
const TEMPLATE = /^[a-z][a-z0-9_]{2,100}$/;
const LOCALE = /^[a-z]{2}(?:_[A-Z]{2})?$/;

export function buildTemplatePayload({recipient,templateName,language="es",parameters=[]}) {
  if(typeof recipient!=="string"||!PHONE.test(recipient))throw new Error("Destinatario internacional inválido");
  if(typeof templateName!=="string"||!TEMPLATE.test(templateName))throw new Error("Plantilla no válida");
  if(typeof language!=="string"||!LOCALE.test(language))throw new Error("Idioma no válido");
  if(!Array.isArray(parameters)||parameters.some(p=>typeof p!=="string"||p.length>200))
    throw new Error("Parámetros de plantilla inválidos");
  return {
    messaging_product:"whatsapp",to:recipient,type:"template",
    template:{
      name:templateName,language:{code:language},
      ...(parameters.length?{components:[{type:"body",parameters:parameters.map(text=>({type:"text",text}))}]}:{})
    }
  };
}

/**
 * Exactly one backend-owned side effect. Production callers must verify
 * appointment status, recipient opt-in, freshness and approved template
 * immediately before invoking. Calls are idempotent at the queue layer.
 */
export async function sendTemplate({
 recipient,templateName,language="es",parameters=[],
 phoneNumberId,accessToken,graphVersion,fetchImpl=globalThis.fetch
}) {
 if(typeof phoneNumberId!=="string"||!ID.test(phoneNumberId)||
    typeof accessToken!=="string"||accessToken.length<16||
    typeof graphVersion!=="string"||!VERSION.test(graphVersion))
   throw new Error("Configuración Meta incompleta o incorrecta");
 if(typeof fetchImpl!=="function")throw new Error("Cliente HTTP no disponible");
 const body=buildTemplatePayload({recipient,templateName,language,parameters});
 const response=await fetchImpl(
   "https://graph.facebook.com/"+graphVersion+"/"+phoneNumberId+"/messages",
   {method:"POST",headers:{"Authorization":"Bearer "+accessToken,"Content-Type":"application/json"},
     body:JSON.stringify(body)}
 );
 if(!response.ok){
   // No devolver contenido de error ni número/tokens a la interfaz pública.
   throw new Error("WhatsApp Cloud API rechazó el envío ("+response.status+")");
 }
 return response.json();
}

/** Verificación challenge GET de Meta, exclusiva para un endpoint servidor. */
export function verifyChallenge({mode,verifyToken,challenge},expectedToken){
 if(typeof expectedToken!=="string"||expectedToken.length<16||
   mode!=="subscribe"||verifyToken!==expectedToken||
   typeof challenge!=="string"||!/^[0-9]{1,40}$/.test(challenge))return null;
 return challenge;
}

/**
 * Verificación HMAC de POST webhook (cabecera X-Hub-Signature-256).
 * Requiere el body RAW; nunca reinterpretar/re-serializar JSON antes de validar.
 */
export async function verifyWebhookSignature(rawBody,signature,appSecret) {
 if((typeof rawBody!=="string"&&!(rawBody instanceof Uint8Array))||
    typeof signature!=="string"||!/^sha256=[a-f0-9]{64}$/i.test(signature)||
    typeof appSecret!=="string"||appSecret.length<16) return false;
 const bytes=Uint8Array.from(signature.slice(7).match(/.{2}/g),n=>parseInt(n,16));
 const key=await crypto.subtle.importKey("raw",encoder.encode(appSecret),
   {name:"HMAC",hash:"SHA-256"},false,["verify"]);
 return crypto.subtle.verify("HMAC",key,bytes,
   typeof rawBody==="string"?encoder.encode(rawBody):rawBody);
}
