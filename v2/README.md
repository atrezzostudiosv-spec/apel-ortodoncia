# APEL V2 · Compilación local

Sitio estático. Python 3.11 o 3.12 y las dependencias fijadas en `requirements.txt`.
La entrada de producción es el paquete privado V2 verificado. Los textos, las fotos y las capturas de revisión residen fuera de este checkout.

```sh
python3 -m venv /tmp/apel-v2-build-venv
/tmp/apel-v2-build-venv/bin/python -m pip install -r v2/requirements.txt
/tmp/apel-v2-build-venv/bin/python v2/build.py --package "$APEL_PACKAGE" --fonts v2/fonts --output "$APEL_PREVIEW"
/tmp/apel-v2-build-venv/bin/python v2/verify.py --package "$APEL_PACKAGE" --output "$APEL_PREVIEW"
python3 -m http.server 8765 --bind 127.0.0.1 --directory "$APEL_PREVIEW"
```

Usar rutas absolutas para `APEL_PACKAGE` y `APEL_PREVIEW`. El directorio de salida debe ser nuevo. La vista arranca en `http://127.0.0.1:8765/`. Servir únicamente la salida de build, con acceso local. El build con `--public-review --prefix /apel-ortodoncia` se puede incorporar al árbol público de Pages después de verificar los recursos autorizados.

La entrada que consulta el generador es `qa/v2-editorial/master-es.json`, `translations-draft.json` y `visual-plan.json` del paquete privado. Los exports y el registro con hashes se leen de `qa/v2-preflight/`. Los recursos referenciados se cotejan con el inventario de originales antes de generar derivados WebP. Los dos logos PNG se copian byte a byte. Poppins y Lora se sirven localmente con las licencias OFL en `fonts/`.

`--pilot` genera las nueve páginas localizadas de portal y de ambas Home. `--prefix /revision` ajusta rutas de navegación y recursos cuando un servidor monta la salida en esa subruta.

## Integración original

| ID | Uso | Adaptación |
|---|---|---|
| ATZ-PGT-002 | Portal → Dental u Ortodoncia | Preflight, runtime y CSS exactos. Dos enlaces HTML marcados. Colores de APEL. La llegada se resuelve desde el documento de destino. |
| Navegación estática nativa | Cabeceras visibles de ambas unidades | Grupos y submenús originales con `details/summary`, sin motor visual añadido. Se sustituye la integración del menú inmersivo según la corrección expresa del usuario. |
| ATZ-SEC-004 | Home Dental, secuencia de autoridad → clínica | Dos escenas, fotografías de archivo, rótulos localizados. En pantallas de hasta 760 px se utiliza el modo estático que ofrece el motor original. |
| ATZ-SEC-007 | Home Ortodoncia, tres capítulos | Fragmento de tres capítulos, imágenes de archivo, enlaces localizados y motor de scroll original. Fallback original integrado. |

Biblioteca fijada en `9ee01f9e4de7208e0f1ec16882239b9124e68f78`. La procedencia y licencias de los archivos están en el registro privado. Estado del build de revisión `client_ready:false`. Los borradores de traducción y los datos de contacto históricos requieren cotejo específico.

## Composición de la revisión

`composition.py` fija los textos de escena y las fotos de ambos recorridos. `navigation.py` fija los destinos de cabecera por unidad. Los títulos de escena se localizan por idioma conservando la jerarquía del fragmento ATREZZO.

La Home Dental incorpora los seis perfiles dentro de su escena de equipo. Las páginas interiores distinguen trayectoria profesional, directorio, clínica, catálogo, tratamiento, ayuda al paciente y contacto. El texto de origen conserva su ID al cambiar de ubicación.

## Recuperación de contenido (2026-12-08)
`content-restoration.json` contiene 15 recursos originales cotejados con el archivo fuente y derivados WebP fijados; `translation-overrides.json` contiene correcciones ES/EN/DE por grupo de IDs fuente. La compilación utiliza los derivados publicados y verifica sus huellas y las de los originales. Las traducciones corregidas son borradores, no revisión clínica. En Dental Home se muestran las especialidades de Minerva y Mirna según sus perfiles originales, conservando el material fuente contradictorio en el archivo maestro y avisando de la vigencia pendiente. No eliminar estos dos archivos ni regenerar desde borradores antiguos sin reconciliar las correcciones.

## Verificaciones de Ortodoncia — WEB APEL 004
Después de los enriquecimientos del build público, ejecutar `python v2/apply_ortho_seo.py PATH_TO_PUBLIC_BUILD` para conservar las metadescripciones revisadas y eliminar los enlaces internos obsoletos. Desde el checkout de la publicación, `python v2/qa_ortho_site.py` valida las 81 rutas; `python v2/qa_ortho_site.py --browser` prueba FAQ, Pacientes y Galería (Playwright Chromium). No ejecutar envíos de formularios. El sitemap, canonical absoluto y redirecciones de producción requieren confirmar dominio y matriz de migración; no publicar el sitemap de revisión ni modificar robots/noindex.

## Dental — 42 páginas de tratamientos
`dental-treatment-copy.json` registra el contenido editorial ES/EN/DE y referencias generales. Los tres archivos `dental-treatment-{es,en,de}.json` contienen los fragmentos finales, metadatos y archivo del HTML histórico público para preservar trazabilidad, incluso de afirmaciones retiradas. El generador los usa con --public-review; la verificación nueva valida contenido y archivo por separado. El verificador histórico de igualdad textual no certifica este enriquecimiento editorial. No se ha ejecutado el rebuild integral sin el paquete privado. 

## APEL Design in Motion
One shared progressive-enhancement system in app.js and style.css, applied to portal identity content, both clinical units, editorial text, photos, cards, and footer columns. The observer starts each reveal only once; content remains visible by default. Existing portal curtains and cross-document transitions remain independent. Interactive controls, sticky navigation, dialogs, forms, and embedded components are excluded. Reduced motion, keyboard focus, hash targets and restored pages bypass the effect. Run `python v2/qa_motion.py WIDTH` for responsive regression checks.

Motion v2: the first screen and hero stay stable; only content below the fold is observed, with early intersection and reduced mobile displacement. The initializer is registered independently of the remaining layout enhancements. The portal's approved curtains remain unchanged.

Motion v3: viewport-entry reveals with measurable opacity and 860–980 ms duration, offscreen-only preparation, stable hero, keyboard/reduced-motion fallback, and Chromium plus mobile WebKit regression checks. Scroll backup releases skipped nodes; CSS releases pending content after 120 seconds as a final fail-safe.

Motion v4: discover after synchronous layout adaptation in an animation frame; refresh after load/font metrics; narrow component exclusions; verify main content candidate counts, not footer-only reveals. Reading/profile anchors stay geometrically stable, with opacity-only entrance.

Motion v5: cards/photos reveal after 36% of their height is exposed, capped at 27% of viewport height, and only inside the lower 83% of the screen. Text waits until 68% exposed, capped at 16% of viewport height, and inside the lower 79%. Cards use a dedicated one-second easing curve without scale, bounce or mobile stagger. Tests assert a card remains pending at an 18px peek and reveals when meaningfully visible.

Motion v6 — ATZ-MOT-013: the approved demonstration is adapted to actual scroll. Eyebrow, title and description use a brief sequential reveal. Cards in each currently visible responsive row rise 28px (22px narrow) from transparent to opaque over 650ms (620ms narrow), staggered by 145ms (100ms narrow). The next row has its own sequence; single-column cards trigger individually. The existing stable first screen, meaningful exposure gate, keyboard/deep link and reduced-motion behavior are retained. The regression test measures card onset spacing in Dental's specialist row.
