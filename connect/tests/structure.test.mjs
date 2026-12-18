import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const base = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = p => readFileSync(resolve(base,p),"utf8");
const html = read("index.html");
const js = read("app.js");
const css = read("styles.css");

test("preview remains independent and strictly marked as a demo", () => {
  assert.match(html, /noindex,nofollow/);
  assert.match(html, /datos ficticios/);
  assert.match(html, /No introduzcas datos personales/);
  assert.match(html, /Sin conexión a agenda, WhatsApp ni expedientes reales/);
  assert.match(html, /src="\.\/app\.js"/);
  assert.match(html, /type="module"/);
  assert.match(html, /href="\.\/styles\.css"/);
  assert.doesNotMatch(html, /<script>\s*[^<]/);
});

test("code integrates tested core and requires explicit simulated consent", () => {
  assert.match(js, /from "\.\/core\.mjs"/);
  assert.match(js, /validateSchedule\(values/);
  assert.match(js, /messageEligibility\(b,type,state\.messages\)/);
  assert.match(js, /name===selectedDemoPatient/);
  assert.match(js, /type="checkbox" name="consent"/);
  assert.doesNotMatch(js, /type="checkbox" name="consent" checked/);
  assert.doesNotMatch(js, /fetch\(.*(?:graph\.facebook\.com|api\.whatsapp\.com)/);
});

test("references to known local assets exist in the repository", () => {
  for(const name of ["o-logo.png","d-logo.png","apel-007-hero-proporcion-corregida.webp","d-room.webp"]) {
    assert.ok(existsSync(resolve(base,"../assets/media",name)), name);
  }
  for(const name of ["poppins-400.woff2","poppins-600.woff2"]) {
    assert.ok(existsSync(resolve(base,"../assets/fonts",name)), name);
  }
});


test("reception exposes a local availability editor and shared rules",()=>{
 assert.match(html,/data-tab="availability"/);
 assert.match(js,/from "\.\/availability\.mjs"/);
 assert.match(js,/getSelectableSlots\(/);
 assert.match(js,/validateRuleAgainstBookings\(/);
 assert.match(js,/validateBlock\(/);
 assert.match(js,/id="weeklyRuleForm"/);
 assert.match(js,/id="blockForm"/);
 assert.match(js,/data-unblock/);
 assert.match(js,/timeInSV/);
});
