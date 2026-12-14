# ATREZZO PROJECT STATUS — APEL

2026-11-17 — Etapa 08 abierta. Etapas 01–07 cerradas.

## Preview web autorizada

El usuario autorizó la creación de una preview en vivo. `main` contiene el generador adaptado y las 108 rutas estáticas con prefijo GitHub Pages. El repositorio sigue público. No se han subido fotografías, logotipos binarios, archivos clínicos ni paquetes maestros. Fotografías y logos no clínicos enlazados desde URLs públicas originales. Los textos clínicos extensos no validados y las imágenes de tratamientos se excluyeron de la preview. Se conserva el paquete integral privado previamente entregado. No se modificó el dominio original ni DNS.

## QA ejecutada antes de transferir

108 rutas compiladas, 0 enlaces internos rotos, 3.888 referencias del árbol Smart Guide verificadas, 0 fotografías binarias. `noindex,nofollow` en páginas. Las pruebas de interfaz previas de la maqueta local no certifican el nuevo hosting. Pendiente comprobar disponibilidad real de Pages, carga de recursos remotos y navegación en navegador.

## Funcionalidades

Se conserva ATZ-NAV-001 original, Smart Guide, Braces Studio, galería, llamada y selector de idioma. WhatsApp desactivado hasta confirmar vigencia. Motion avanzado, traducciones completas, contenido clínico, fuentes y validación editorial pendientes. `client_ready:false`. No se declara etapa 08 cerrada.

## Decisión de aceptación visual — 17/11/2026

**Diseño V1 rechazado por el usuario: no representa el estándar ATREZZO Design in Motion.** No utilizar como referencia estética ni como diseño aprobado. Se conserva la arquitectura y el código funcional verificable, no la composición visual. El cumplimiento de rutas no equivale a cumplimiento creativo. El handoff ya rechazaba la estética template y exigía cinco actos editoriales, fotografía narrativa, retícula asimétrica, familias diferenciadas y motion real. La V1 no satisface ese criterio: bloques estáticos convencionales, ritmo tipográfico y fotográfico insuficiente, jerarquía y narrativa sin desarrollo, únicamente ATZ-NAV-001 integrado; motion narrativo pendiente. La evidencia local de portada muestra además un retrato no renderizado. La preview queda como versión rechazada, no como versión para cliente. La etapa 08 permanece ABIERTA; no avanzar a etapa 09 ni publicación definitiva. La siguiente construcción debe intervenir las familias visuales y el motion desde la dirección aprobada, preservar rutas/identidad/funcionalidades y verificarse integralmente antes de presentar otra entrega. No repetir etapas 01–07 ni solicitar aprobación de un hero aislado.

## Rectificación de alcance del rechazo — 17/11/2026

**RECHAZO INTEGRAL DE LA IMPLEMENTACIÓN V1.0.** El usuario aclara expresamente que no considera correcto nada de lo creado: percibe un retroceso frente al website original, sin elegancia ni Design in Motion. Esta decisión sustituye cualquier interpretación anterior de aceptación parcial. Ninguna interfaz, funcionalidad, traducción, composición ni código de V1 se considera aprobado por el usuario. La arquitectura y los requisitos de las etapas 01–07 siguen vigentes como decisiones del proyecto, no como aprobación de su implementación en V1. El código V1 se mantiene en el historial únicamente como evidencia técnica; cualquier reutilización exige comprobar su fidelidad a los requisitos originales, no se presume válida. No presentar la preview V1 al cliente ni invertir más trabajo en maquillar esa implementación. La etapa 08 permanece abierta y la construcción deberá partir del handoff aprobado, con el website original como umbral mínimo de calidad, integración verificable de los motores ATREZZO y control de calidad visual y funcional integral. No se ha efectuado aún una reconstrucción ni se ha desactivado el hosting con este cambio documental.

## Cambio de alcance autorizado — portal + dos websites (17/11/2026)

El usuario revoca la unificación anterior: recuperar la entrada histórica con dos mitades de igual protagonismo, APEL Ortodoncia y APEL Dental, reinterpretadas visualmente con elegancia contemporánea 2026. Cada entrada conduce a un website independiente, con su propio inicio, menú, identidad intacta y recorrido. El portal es exclusivamente de elección, no una tercera marca. Mantener idiomas ES/EN/DE, acceso directo entre unidades, contenido auténtico y funciones pertinentes. La estructura anterior de 36 IDs/108 rutas deja de ser una cifra obligatoria por este cambio confirmado; elaborar mapa separado con trazabilidad y redirecciones antes de implementar. Exclusividad de biblioteca ATREZZO: no importar patrones de otras fuentes ni reconstruir efectos. Consultar registro vigente, ficha y demo; importar archivos y runtime exactos, comprobar hashes y fidelidad visual/funcional. Composición estática, contenido y accesibilidad propios de APEL; ningún motor o interacción visual inventada. Si falta un patrón exacto, declararlo y no simularlo. V1 continúa rechazada. Esta actualización es documental: no se ha modificado la implementación ni publicado una nueva versión.

## V2 · Gate de entrada y procedencia — 17/11/2026

**Fase activa: 08 — EN PROCESO.** Rama local `design/apel-v2-codex`, desde `main` en `7814c46b75253e6878360626e3e70238616ef81e`. El único cambio frente a la base citada por el contrato es la incorporación del gate de arranque a `AGENTS.md`. El árbol inicial fue verificado limpio.

### Trabajo realizado y verificado

- El verificador del handoff y la comprobación del manifiesto SHA-256 pasaron. Se confirmaron 47 originales, 47 IDs propuestos, 141 rutas sin duplicados, 3.942 nodos y 376 recursos inventariados. Cada nodo del inventario se cotejó por posición, etiqueta, texto normalizado y SHA-256 con el HTML original.
- Se cotejaron los alias de inicio por orden, contenido, enlaces y medios. Se registraron las diferencias de ambos perfiles cruzados, los datos de contacto divergentes y las referencias a recursos sin recuperación. Existe un borrador privado de clasificación por nodo con los originales intactos. Faltan reconciliación y secciones de destino definitivas, traducciones EN/DE y selección de medios y encuadres por página.
- Se verificó el catálogo y se exportaron los siete IDs de la partitura desde `9ee01f9e4de7208e0f1ec16882239b9124e68f78`, con el blob de registro previsto. Se cotejaron los archivos exportados byte por byte y se registraron guías, licencias y huellas. `client_ready:false`.
- Las siete demos originales pasaron las comprobaciones específicas en Chrome a 375, 768, 1024 y 1440 px. Las comprobaciones incluyen Split multipágina y retroceso, teclado del menú, scroll de ida y vuelta en ambas escenas narrativas, foco de microinteracciones y visibilidad del texto animado. El `npm test` global del catálogo sí se detuvo en `tests/brand-contract.mjs` por la huella del favicon del propio catálogo. Esta prueba es independiente de los archivos que exportó APEL.
- El borrador y la evidencia de catálogo se conservan localmente en `qa/v2-preflight/` del paquete privado.

### Pendiente y restricciones de entrega

La construcción V2, el build y las pruebas en páginas cliente están pendientes. No existe PR ni preview V2. El repositorio APEL sigue público según GitHub. La transferencia de material del cliente requiere verificar destino privado y acceso autorizado. Las fuentes, matrices sensibles y comparativas con material privado permanecen fuera de Git y del webroot.

**Siguiente acción:** completar en local el master editorial ES/EN/DE y la partitura por página para iniciar el piloto de integración.

## V2 · Compilación privada navegable — 17/11/2026

**Fase activa: 08 — EN PROCESO.** Compilación local de portal y ambos websites, con 47 páginas canónicas y 141 rutas ES/EN/DE. El código V2 está en `v2/`. El build de revisión está en `qa/v2-review/` del paquete privado. Las fuentes y las evidencias están fuera del webroot y de Git.

- Master por página y partitura de las 47 páginas en `qa/v2-editorial/`. El borrador enlaza 871 IDs de texto a DOM y conserva el inventario completo de 3.942 nodos con razones y trazabilidad preliminares. 587 traducciones únicas por idioma generadas localmente; DE por pivote EN. Pendiente revisión clínica y editorial, cotejo completo de fuentes y terminología.
- Cuatro IDs integrados desde archivos exactos: ATZ-PGT-002, ATZ-NAV-001, ATZ-SEC-004 y ATZ-SEC-007. El modo reducido original del Handoff se activa también a 760 px o menos para mantener el flujo normal en móvil. Los tres IDs opcionales de la matriz sin escena aplicada siguen en modo estático. 14 derivados WebP, dos logos de bytes intactos y Poppins/Lora servidas localmente bajo OFL.
- 141/141 rutas verificadas estáticamente, también bajo prefijo. El verificador detectó deliberadamente la eliminación de un bloque, una traducción ausente y un enlace roto. 64 comprobaciones Chromium pasaron: portal a ambas Home, teclado y Escape, scroll inicial/intermedio/final/inverso, fallbacks sin JS y con movimiento reducido, familias representativas en alemán y FAQ, galería, guía y ligas. Se conservaron capturas comparadas del portal y las Home en `qa/v2-client/`; `client_ready:false`.
- Pendientes: validación semántica y clínica de la cobertura y traducciones, revisión visual y de fidelidad integral por familia, WebKit, zoom, dispositivos, contacto, derechos de publicación y privacidad. La guía local es un selector de navegación y las ligas usan una paleta de demostración. No hay PR ni publicación; el remoto APEL sigue público según la verificación de entrada.

**Siguiente acción:** cotejar editorialmente el master navegable con las fuentes y variantes ES/EN/DE, empezando por implantes, infantil, perfiles André/David y FAQ/SOS.

## V2 · Preview pública autorizada para revisión — 17/11/2026

La autorización expresa para GitHub Pages sustituye la restricción de visibilidad de la preview. El dominio oficial y su DNS quedan fuera de esta intervención. Etapa 08 en validación integral, pendiente de aceptación.

- Compilación estática del commit V2 `458ec143c6f8245f2f90bfc445c8625c5f9e3884`, con las 141 rutas bajo `/apel-ortodoncia`. Se conservan las advertencias visibles de revisión clínica y de traducción. Se aplicó la corrección aprobada de la mención a Brident en el texto público.
- Se cotejaron procedencia y consentimiento general documentado para fotos originales de clínica y equipo. Tres fotos de procedimientos se cambiaron por los retratos correspondientes del directorio original. Otras dos imágenes se sustituyeron por originales sin radiografía ni documentación visible. Se incluyeron 14 fotos y dos logos, sin material de pacientes identificado en la revisión. Los archivos privados y las evidencias quedan fuera de Pages.
- Se conservaron los motores ATREZZO originales y el historial V1. La revisión pública no certifica contenido clínico, traducciones ni la aprobación del website definitivo.

## Corrección de estructura y diseño — etapa 08 en validación

Se retoma la versión publicada `80e85636` y la comparación con la estructura original y la biblioteca ATREZZO. El usuario exige cabeceras visibles con los grupos originales y una composición diferenciada por unidad y familia.

- Cabeceras de Ortodoncia y Dental recuperadas con sus grupos, submenús, destinos originales localizados, logo contextual, idiomas y cruce de unidad. Se utiliza HTML nativo con apertura por teclado y toque. El menú inmersivo anterior se retiró según la corrección solicitada.
- Portal con fotografía de ambas unidades y dos accesos de igual peso. Ortodoncia articula clínica, método, tres capítulos y ayuda al paciente. Dental organiza dirección profesional, trayectoria, tratamientos por familias, los seis profesionales y cita.
- Tratamientos, perfiles, directorios, clínica, galería, ayuda y contacto tienen composiciones específicas. Se mantiene la trazabilidad de los bloques del master y el aviso de revisión.
- ATZ-PGT-002, ATZ-SEC-004 y ATZ-SEC-007 conservan los archivos originales fijados. Los textos de escena se localizaron deliberadamente. Se seleccionaron dos retratos publicados de cuerpo más amplio para evitar que los titulares ocupen el rostro.
- Verificación local de las 141 rutas en Chrome con sus imágenes. Pasaron 96 comprobaciones de navegación, tres capítulos y ambos relevos, Handoff en ambas direcciones, reduced-motion y familias representativas en ES/EN/DE a 375/768/1024/1440. Los grupos de cabecera también se probaron sin JavaScript. Evidencia privada en `qa/v2-revision-diseno/` del paquete.
- La publicación es una preview autorizada para revisión. Continúan pendientes la aceptación visual integral del usuario, el cotejo clínico y de traducciones y la comprobación en WebKit/dispositivo físico. `client_ready:false`.

**Siguiente acción:** revisión integral del conjunto online por el usuario y resolución de observaciones de etapa 08.

## Corrección de integridad informativa — 08/12/2026

Etapa 08 — EN VALIDACIÓN. Intervención limitada a contenido; no se modifican motores ATREZZO ni navegación, arquitectura, dominio o identidad. Partiendo de `63e6cb63cd248d9c91f5a13ea7df0a6d40482744`, se recuperan 15 imágenes originales no identificativas verificadas por hash: cuatro fotos de instalaciones, seis imágenes de aparatos y cinco ilustraciones SOS (siete posiciones de origen). Galería Ortodoncia pasa de 4 a 8 fotos distintas en ES/EN/DE. No se publican fotos con pacientes o menores identificables ni el recurso Brackets-autoligables no recuperado. Se corrigen 80 grupos de traducción en Home Dental, citas, FAQ, SOS y aparatos; el español original se conserva salvo dos etiquetas de especialidad de Home Dental conciliadas explícitamente contra los currículos originales de Minerva y Mirna y señaladas como pendientes de vigencia. Se conservan las versiones originales en el archivo maestro. El generador y el verificador incorporan los dos registros de corrección para evitar regresiones. No se afirma que la totalidad de las 141 rutas esté editorial o clínicamente validada: quedan otras traducciones, resto de medios y fuentes faltantes, datos de contacto, garantías/financiación, paleta de ligas, legal y aceptación clínica. No hay revisión clínica, jurídica ni pruebas de navegador acreditadas por esta intervención. `client_ready:false`.

## CareWell — 2026-12-09 · inicio de adaptación (rama de desarrollo)

Alcance actualizado por el usuario: Raleway, ATZ-WEB-010 v1 CareWell Clinic, portal y dos unidades, tres idiomas, transición Split global, Pages existente. Respaldo `backup/pre-carewell-2026-12-09` en `4412f2ef914ecafe08be6329e1466cb6f52e686a`. No publicar cambios sin QA visual/técnico. Se trabaja con el contenido ya presente; no se vuelve a capturar el sitio original.

Primer cambio: adaptación estática de Navbar/Hero y botones del código CareWell fijado en `9de36da036699f910cee51e8af37667535c081cd`. Se mantiene el generador y las páginas HTML actuales. Se incorpora Raleway original OFL, se añade navegación responsive y hover de escritorio y se marca la navegación interna para usar el runtime Split existente (480/560 ms, mismos archivos). Se reorganizan los seis heroes localizados conservando los IDs de texto y los medios publicados. El contenido demo no se importa. El resto de familias, control de traducciones, revisión de fuentes privadas, pruebas de navegador y publicación continúan pendientes. `client_ready:false`.

Se amplía el primer ciclo a las composiciones compartidas de PageHero, InfoBar (enlaces reales de APEL, sin datos demo), ServiceCard/ServicesGrid, ServiceDetail, DoctorCard, FAQ, galería, contacto, selector de ligas y pie de página. Se conservan las fuentes de datos y el HTML base. No se crean campos de formularios no documentados ni se habilitan envíos. No se ha certificado aún el resultado en navegador ni se ha publicado. Se mantienen los archivos originales de Split sin cambios.

Se incorporan prototipos visuales de formulario en las nueve rutas de contacto/cita (ES/EN/DE), con cuatro campos convencionales provisionales — nombre, correo, teléfono y mensaje — elegidos solo para validar la interfaz CareWell. No son un inventario confirmado de los formularios originales. No existe elemento form, action, name, envío ni entrada habilitada; campo y botón desactivados. La configuración y prueba funcional siguen reservadas a la entrega. 

## Rectificación de referencia visual — 09/12/2026
El usuario indica que el diseño desarrollado en APP ATREZZO es la referencia obligatoria, ya basado en CareWell. Se localiza su artefacto privado verificado, commit y CSS exactos en CAREWELL-PROVENANCE.md. La adaptación independiente previa no se considera referencia visual final. No fusionar hasta adaptar y cotejar el diseño existente, conservar las 141 rutas y verificar en navegador. No modificar APP ATREZZO ni publicar material privado.

## Design direction superseded by user — 2026-12-09
APP is the verified content and structural source, NOT a binding visual design. Library ATZ-WEB-010 CareWell original is the main design authority. Recover Hero highlights, overlapping icon InfoBar, four-column ServiceCard grid, WhyChoose split photo/copy, Doctors cards, CTA banner and light footer. Existing ATZ narrative retained after core homepage sequence. No invented testimonial, medical stats, opening hours, social links or patient claims. StatsBar and Testimonials deferred for lack of confirmed equivalent content. Use original public assets only. Preserve all original route and source block IDs. Current redesign is subject to browser QA and visual review; prior APP reference note above is superseded.

## Ajuste cromático — 09/12/2026
El usuario limita la paleta de marca a dos verdes tomados de sus capturas (aproximaciones por compresión WebP: #C0D72B y #ACBF2E), blanco #FFFFFF y café existente #643608. Se conservan expresamente los colores ya aprobados del header y submenús, incluidos sus tonos claros y activos. Split en verde, mismo movimiento. Se retira el enlace al blog externo de la navegación en ES/EN/DE; se mantienen las trazas históricas de contenido. No se altera estructura, fotografía, logo, componentes ni formularios.

## Jerarquía tipográfica — 09/12/2026
Usuario aprueba conservar Raleway y aligerar toda la interfaz: titulares y secciones 500, tarjetas 600, descripciones 400, menú y CTA 500. Se eliminan los pesos de interfaz superiores a 600 sin modificar el archivo variable original, colores, rutas, imágenes ni movimientos. Se añaden comprobaciones de peso calculado en el navegador.

## Dirección hero ATREZZO — 09/12/2026
Usuario solicita sustituir todas las cabeceras interiores genéricas y portadas por héroes fotográficos, degradado negro desde la izquierda, tipografía Raleway blanca y CTA verde. Se adapta el portal dividido, seis home y 132 interiores de las 141 rutas ES/EN/DE con perfiles, tratamientos, clínica, equipo y cabeceras compactas para contacto, pacientes y privacidad. Se reutilizan fotos del repositorio; para tratamientos sin foto individual se utiliza contexto real de la unidad, no una imagen clínica inventada. No se modifican archivos originales ni componentes de scroll, contenidos, transiciones, navegación o formularios. Transformación en el runtime compartido, fallback HTML existente; no se ha rediseñado 404 (documento de error independiente). QA comprueba una cabecera por ruta, portal dividido, fotos, degradado y tipografía.

## Estándar de altura y perfil Dental — 09/12/2026
Se unifican alturas de hero independientemente de líneas del título; la portada usa fotografía cover ocupando todo el alto del área visual, sin deformar la imagen, con recorte provisional hasta recibir fotos de mayor resolución. El Dr. André dispone de tres rutas propias en Dental (ES/EN/DE), con la misma biografía confirmada de su perfil existente, navegación y cita Dental. Se conservan las 141 rutas anteriores y se añaden tres. El portal conserva las dos entradas independientes. No se cambia texto clínico.

## Header ATREZZO — 09/12/2026
Usuario aprueba retirar Inicio de la navegación visible, mantener el logo como acceso a la home de cada unidad, dejar Contacto como enlace ordinario y separar el CTA Reserva tu cita (ES), Book an appointment (EN), Termin vereinbaren (DE). Dental conserva su página de citas; Ortodoncia utiliza su contacto existente como destino de solicitudes, sin introducir sistema de reserva ni activar formularios. Implementado en el runtime común después de los consumidores anteriores de la navegación; HTML de fallback no cambia. Header y menú móvil conservan sus colores, idiomas, enlaces cruzados, accesibilidad y transición Split. QA comprueba todos los destinos y etiquetas, ausencia del enlace Inicio duplicado y CTA independiente visible.

## Navegación contextual ATREZZO — 09/12/2026
Usuario aprueba modernizar todos los índices y listas de navegación equivalentes. Se conserva cada enlace y su etiqueta original; índices .toc con separadores, sin viñetas/subrayado, chevron, indicador verde activo y sincronización al hacer scroll. Sidebar sticky en escritorio; índice desplegable antes del contenido en móvil, con aria-expanded, teclado, Escape y foco en destino. Listas relacionadas, guía y enlaces de equipo comparten tratamiento visual. Enlaces integrados en texto mantienen subrayado. Sin cambios clínicos, rutas ni componentes de portada. QA comprueba estilos/targets y comportamiento real del índice.

## Arquitectura de tratamientos — 09/12/2026
Se sustituye el índice de aparatos por catálogo de ocho opciones existentes; siete fichas nuevas por idioma y reutilización de Alineadores. 165 rutas, 55 por idioma. Brackets autoligables estéticos agrupados con autoligables. Se usan ilustraciones originales; dos fichas sin foto específica llevan iconografía neutra y hero de clínica. Enriquecimiento general con fuentes BOS, AAPD, NHS inform y revisión sistemática; no se confirma oferta vigente ni se añade tratamiento nuevo. Texto histórico íntegro conservado en desplegables de revisión, no como promesa actual. No se separan tratamientos interdisciplinarios ni prestaciones de contenido insuficiente; otras páginas Dental ya individuales mantienen su estructura. Menú de otras fichas enlaza directamente. Catálogo con tarjetas de acceso directo, no flip obligatorio. Transformación reproducible v2/expand-appliances.mjs sobre un build fresco de GitHub Pages; no se ejecutó el generador privado (paquete no disponible). QA compara trazas clínicas agrupadas con las originales y prueba clics reales en los tres idiomas.

## Contenido editorial de aparatología — 09/12/2026
Usuario aprueba desarrollar las ocho fichas de aparatología con información educativa específica, sin inventar prestaciones ni resultados. 24 fichas ES/EN/DE, seis bloques (definición, indicación y problemas, funcionamiento, ventajas y límites, cuidados y FAQ) más CTA. Aproximadamente 219–237 palabras en español por ficha, más encabezados y CTA. Fuentes clínicas y estado de aprobación en v2/clinical-editorial.json; consulta documental 09/12/2026. Archivo histórico íntegro conservado en commit b8499d5f99a395dbeb5141dde127e9d523483e1c; las 87 trazas migradas se verifican contra ese commit y las fuentes originales. Se retiran del cuerpo visible los avisos editoriales, el desplegable histórico y los pies de procedencia de las imágenes; no se elimina el noindex ni el indicador global de revisión. No se afirma que la clínica ofrezca métodos o marcas adicionales. Aprobación clínica y lingüística pendiente. Repositorio público: la documentación interna significa fuera de la interfaz, no confidencial. El generador v2/expand-appliances.mjs reproduce la capa editorial tras la expansión; no se ejecutó el build privado. QA incluye las 165 rutas, los bloques, preguntas desplegables y navegación directa.

## Concepto de tratamiento: contenido, SEO y sidebar — 10/12/2026
Se amplían las tres versiones de concepto con título SEO, descripción específica, H1 y seis secciones de educación clínica, tres FAQ, enlaces internos y CTA. Original conservado en commit 30d2309d5f4a22734db9d89ee1bd78dab8189fe8; trazas y fuentes en v2/concept-editorial.json. Se conserva noindex,nofollow y revisión clínica/lingüística pendiente. Se retiran promesas absolutas. No se crean nuevas prestaciones. Hero existente permanece hasta recibir su fotografía por Drive; se reserva espacio 4:3 para imagen interior. Se unifica el directorio lateral común de tratamientos eliminando duplicados de enlaces originales con el menú y conservando destinos únicos. Se elimina el borde exterior redundante y alinea el encabezado con enlaces. Transformación reproducible v2/enrich-concept.mjs; no se ejecutó el generador privado. No se ha publicado fotografía nueva.

## Identidad, heroes limpios y fotos de concepto — 10/12/2026
Usuario aprueba denominación Apel Ortodoncia en contenidos y SEO de la unidad y protagonismo profesional del Dr. André Apel y la Dra. Verónica Girón de Apel, sin inferir especialidades. Se acortan H1 de concepto ES/EN/DE; se conserva enfoque diagnóstico en metadata y contenido. Se retiran todas las migas de pan generadas de la interfaz, no las rutas ni enlaces principales. Drive→GitHub verificado: se incorporan dos WebP originales aportados por usuario (hero y figura interior), sin modificar bytes ni permisos Drive; no se atribuyen equipos o resultados a las imágenes. La figura conserva el formato cuadrado. QA permite exclusivamente las dos nuevas imágenes por SHA; se mantienen fuentes originales, estado noindex y aprobación clínica pendiente. No se modifica la rama antigua de hero preparada antes de la ampliación SEO.

## ATZ-MIC-003 y acento tipográfico — 10/12/2026
Usuario solicita acento verde y mayor tamaño de Ortodoncia, mejor contraste del CTA y efecto ATZ-MIC-003 en verde. H1 concepto mantiene texto/SEO, dos líneas y palabra acentuada por idioma; resto de heroes sin cambio tipográfico. CTA blanco con texto café (contraste), relleno verde ascendente y flecha diagonal doble del componente original de biblioteca (0.38s, easing original); header conserva verde base y relleno verde principal. Se aplica a enlaces de acción .button y .header-book-cta, no a navegación ni controles funcionales. Se copian fuentes originales de ATZ-MIC-003, runtime y CSS de la biblioteca SHA 7c1084b80342f6d12f51a21fbd5b2f193c1d62da; adaptación CSS acotada a enlaces, mount original, sin alterar movimiento. Mantiene reduced motion, foco, destinos, Split y noindex. No modifica fotos ni contenido clínico. QA añade comprobación de estructura, color, movimiento, teclado y destino.

## Inicio de tratamiento — 10/12/2026
Usuario autoriza enriquecimiento SEO y diseño de la página en tres idiomas. Cinco fases fieles a la fuente (consulta, diagnóstico con modelos/radiografías/fotos, presentación de plan/duración/costes, tratamiento, retención), preparación y cuatro FAQ con orientación general contrastada BOS/NHS. No se inventan precios, pruebas obligatorias, plazos, servicios ni garantías. Identidad Apel Ortodoncia y ambos doctores. Hero con WebP de Drive (1664×936, blob 8666b122f61fa3e690bc0d4381381f8616eacd18), sin repetir fotos del concepto; no se añade imagen interior irrelevante. Recorrido numerado y sidebar de preparación/enlaces, CTA de contacto y teléfono original. Metadata centrada en primera consulta y etapas, diferenciada de concepto. Archivo histórico íntegro en 2250ab84b0daedf19c46242f8ad8388d6e1eb869, trazas y fuentes en v2/starting-treatment-editorial.json. Transformación reproducible v2/enrich-starting-treatment.mjs; no se ejecutó el build privado. Aprobación clínica y lingüística pendiente; noindex se conserva. QA 165 rutas, cinco etapas, imagen y enlaces. Se parte del merge validado ATZ-MIC-003.


## Limpieza de presentación — 10/12/2026
Se retiran flechas decorativas de CTA, portal y tarjetas; galería usa etiquetas Anterior/Siguiente traducidas. ATZ-MIC-003 mantiene relleno verde, foco y duración. Tarjeta de ayuda con texto multilínea sin recorte y CTA «Agendar cita» (traducciones equivalentes), conservando el destino y teléfono. Se ocultan avisos de revisión y formularios de prueba desactivados de la interfaz, no se activa ningún envío ni se declara validación clínica. Se conservan notas de educación clínica, trazabilidad interna y noindex. Se sincronizan assets y v2; QA actualizado para CTA sin flecha.


## Inicio de tratamiento — ajuste de cierre 10/12/2026
Se elimina el bloque lateral «Sigue informándote» en ES/EN/DE por redundancia con la navegación principal y competencia con el CTA final. Se mantiene la preparación de primera consulta, en flujo natural sin scroll interno ni recortes. Se conservan contenido, FAQ, enlaces de navegación principal, fotos, CTA y teléfono. Se actualiza el generador y la comprobación de ausencia del bloque.


## Inicio de tratamiento — restauración sticky 10/12/2026
Se recupera el comportamiento sticky de la única tarjeta de preparación en escritorio. Se mide la altura real del encabezado y la tarjeta; sticky solo cuando cabe completa, sin scroll interior, y limitada al grid antes del footer. En móvil o ventanas demasiado bajas queda en flujo normal para que todo el contenido sea accesible. No se repone «Sigue informándote» ni se cambia el contenido. Se sincronizan assets/v2 y QA.


## Concepto de tratamiento — lateral completo 10/12/2026
Se elimina la altura máxima y el scroll interno del lateral de concepto (ES/EN/DE), preservando Todos los tratamientos y ¿Necesitas ayuda? con ambos CTA. Se reutiliza la detección de espacio disponible bajo el encabezado para sticky solo si cabe íntegro, limitado al grid antes del footer. En móvil o ventanas bajas, flujo natural sin recorte. No se modifican textos, enlaces ni otras páginas. Assets/v2 sincronizados y QA ampliado.


## Catálogo de aparatos — diseño editorial y SEO 10/12/2026
Se enriquecen las tres versiones de la página de catálogo, con introducción, tres grupos (aparatos durante crecimiento, brackets, alineadores), criterios de elección, tres preguntas frecuentes y CTA final. Se mantienen los ocho destinos originales, los IDs, tres bloques de procedencia, seis WebP originales y noindex. Se sustituyen dos placeholders sin foto por tarjetas editoriales de texto (no se localizaron imágenes identificadas en búsqueda Drive); se retira la flecha decorativa. Grid de dos columnas con aire, jerarquía H1/H2/H3, navegación de salto y alineadores en tarjeta destacada horizontal; móvil una columna. Se conservan diferencias de indicación y no se introducen nuevos servicios ni garantías. Orientación general basada en BOS https://bos.org.uk/patients/treatments/orthodontics-for-adults/treatment-brace-types/ y NHS https://www.nhs.uk/tests-and-treatments/braces-and-orthodontics/; validación clínica y lingüística pendiente internamente. Se añade transformación reproducible y QA.


## Catálogo de aparatos — introducción editorial a dos columnas 10/12/2026
Referencia visual aportada por usuario: composición de PES con titular separado del texto. APEL conserva contenido y trazas; nombre de marca como kicker con línea verde, titular partido en dos pesos con segunda línea verde oscuro ya existente (#59670b, contraste sobre blanco), cuerpo y navegación de saltos a la derecha. Una columna en móvil/tablet estrecha. Sin cambiar cards, textos, rutas ni fotos. Actualizado generador y QA.


## Catálogo — composición editorial aprobada 10/12/2026
Se implementa la referencia visual aprobada: primera línea más pequeña y ligera, segunda línea dominante en peso 800 y verde oficial #C0D72B con punto final; divisor vertical verde fino en escritorio; tres accesos con iconos lineales propios en una fila independiente a todo el ancho, apilados en móvil. Se conservan los párrafos, rutas, trazas y tarjetas. El verde lima en blanco se mantiene por petición explícita como decisión visual (contraste bajo); no se aplica a texto descriptivo. Se sincronizan assets/v2 y QA.


## Fotografías de catálogo y aparatología removible — 10/12/2026
Se incorporan cuatro WebP aportados por usuario desde Drive, sin modificar sus bytes. Catálogo: hero horizontal y vertical según viewport. Removible: hero panorámico en escritorio; imagen de detalle en móvil (encuadre completo) y figura interior; se actualiza también la tarjeta de catálogo para coherencia visual. Se mantienen los archivos históricos, textos y dimensiones del hero. Alt ES/EN/DE, picture responsive, QA de origen y blob. No se presentan las ilustraciones como resultados clínicos ni se atribuyen marcas.
- assets/media/apel-hero-tipos-aparatos-desktop.webp · 009f70dbb174eb332c45ef4cc4701eb17d40a329
- assets/media/apel-hero-tipos-aparatos-movil.webp · 420e70c4f29fd2a81f500d2c4204dcb48458ee16
- assets/media/apel-ort-001-hero-aparatologia-removible.webp · f7045fa9bc8763c567908cc9dc7c3c4eb8ed5490
- assets/media/apel-ort-001-aparatologia-removible.webp · 4e507dfb4ff69875c9e9ffdfe6846ba38ac0fba2


## Heroes móviles dedicados — 10/12/2026
Se incorpora el WebP vertical de aparatología removible localizado en Drive, 1080×1920, blob a9dfa893f7cc1c8027fd6c716819cb056cfc4ce5. Sustituye la reutilización provisional de la imagen horizontal de detalle exclusivamente en el hero móvil. Catálogo conserva su WebP vertical. Se amplía la zona fotográfica móvil en ambos heroes para que el encuadre vertical y los aparatos sean visibles antes del texto. No se modifican las imágenes de escritorio, tarjetas ni contenido. QA actualizado para verificar currentSrc.


## Estándar global de heroes móviles — 10/12/2026
Referencia de maqueta aprobada: fotografía integrada con degradado inferior blanco y texto adelantado sobre la transición. Se elimina min-height rígido y bloque negro exclusivamente en <=680px; todas las páginas interiores, home Dental/Ortodoncia y portal ES/EN/DE usan composición adaptable. Se conservan textos, enlaces, assets y desktop. CTA en verde corporativo con texto café (contraste), secundarios blancos; kicker y acentos textuales verde oscuro legible sobre blanco. Los dos títulos de aparatos usan acento semántico móvil sin modificar el texto ni el desktop; concepto adapta su acento existente. No se agrega texto de maqueta ni se altera la fotografía. QA ampliado para fondo, gradiente, solape, altura natural y colores según viewport.


## Estándar de lectura móvil — 10/12/2026
Texto corrido justificado en móviles (<=680px), última línea al inicio, separación silábica automática según idioma y saltos de palabra de emergencia. Se conservan alineaciones de títulos, etiquetas, botones, menús y textos auxiliares identificados. En el catálogo, las descripciones de los grupos aprovechan el ancho completo bajo el encabezado numerado. No se modifican textos ni escritorio. CSS de assets/v2 sincronizado y QA de catálogo ampliado.


## Aparatología funcional — imágenes 10/12/2026
Tres WebP de Drive incorporados sin cambiar bytes: horizontal para hero desktop, vertical para hero móvil, detalle para figura interior y tarjeta catálogo. ES/EN/DE. Reutiliza el estándar móvil aprobado con degradado blanco y texto integrado; se conserva el contenido y escritorio de otras páginas. Generador y QA sincronizados.
- assets/media/apel-ort-002-hero-aparatologia-funcional-movil.webp · f315eb917b87e093d640d94e573ab38b717d1b45
- assets/media/apel-ort-002-aparatologia-funcional-hero.webp · 33b0ae5d6b9fe3de2919bbe943aab08e8e0c9234
- assets/media/apel-ort-002-aparatologia-funcional.webp · c8f64b4de6727b2e47a002c0c78f7e491bb59101


## Prueba de dirección clínica blanca en heroes de escritorio — 10/12/2026
Por petición del usuario, variante blanca reversible en desktop/tablet (>680px) de todos los heroes y portal de ambas unidades, ES/EN/DE. Gradiente lateral blanco en interior y home, inferior blanco en portal, texto oscuro y acentos verde oscuro por contraste. CTA principal verde oficial con relleno hover verde secundario; secundario blanco. Se mantienen fotos, contenido, proporciones, transiciones y reglas móviles aprobadas. No se modifica la fotografía ni se introducen nuevos contenidos. Pendiente valoración visual del usuario. QA actualizado para superficies, gradiente y colores; bloque CSS aislado al final de assets/v2 para facilitar reversión.


## Ajuste universal del degradado blanco de escritorio — 10/12/2026
Se sustituye la variante invasiva por una única regla para todos los heroes clínicos (home, perfil, equipo, tratamientos y páginas interiores) en desktop/tablet desde 681px. Blanco sólido hasta 24%, transición y transparencia completa desde 60% (antes 78–94% según variante). Se eliminan las excepciones de gradiente lateral por tipo y tablet. El portal conserva su degradado vertical por su estructura distinta, y móvil conserva su estándar aprobado. No se modifican imágenes, encuadres, contenido ni CTAs. Pendiente comprobar composición visual y legibilidad de títulos largos.


## Restauración del hero oscuro original en escritorio — 10/12/2026
El usuario rechaza la prueba blanca desktop por pérdida de definición y transición visible. Se restablecen exactamente assets/style.css, v2/style.css y las expectativas QA del commit e6318f9 (anterior a la prueba blanca). Se conservan el degradado blanco móvil aprobado, texto justificado, imágenes funcionales y removibles responsive, y el resto de cambios. El portal desktop recupera también su composición oscura original. No se toca ningún HTML ni imagen.


## Aparatos rompehábitos — imágenes 10/12/2026
Tres WebP de Drive incorporados sin cambiar bytes: horizontal para hero desktop, vertical para hero móvil, detalle para figura interior y tarjeta catálogo. ES/EN/DE. La tarjeta antes sin foto pasa a composición horizontal de ancho completo, conservando sus textos y enlaces. Desktop negro original; móvil blanco y texto justificado según estándar aprobado. Generador y QA sincronizados. No se modifica contenido clínico.
- assets/media/apel-ort-003-hero-aparatos-rompehabitos-movil.webp · 53a32167f066921ac5544f9d333ac019aea21b9c
- assets/media/apel-ort-003-hero-aparatos-rompehabitos.webp · 794c49ac65b1035637ad61be26d6ca0d6c31da06
- assets/media/apel-ort-003-aparatos-rompehabitos.webp · aa8f7db810e7d8e6d18f93ab32c6b2aa753b5dcb


## Catálogo editorial — diseño ligero aprobado 10/12/2026
Composición de catálogo sin bordes exteriores ni sombras, fotografía con esquinas suaves, texto y accesos editoriales de una línea inferior verde y signo + de 13px sin círculo. Toda la ficha conserva su enlace y foco accesible; se conserva el contenido y las 8 rutas, incluyendo alineadores al final. Dos columnas amplias, rompehábitos y alineadores como destacados horizontales, brackets en fichas horizontales en pantallas >=1200px y adaptación a una columna en móvil. Sin iconos dentales en fichas ni botones repetidos. Brackets convencionales permanece editorial sin foto propia; Drive no pudo verificarse (404), no se inventan imágenes. Se mantiene el hero oscuro desktop y blanco móvil, introducción y navegación de saltos aprobadas, SEO y fotografías originales. CSS assets/v2 sincronizado; QA de estructura, accesos, responsive y enlaces.


## Brackets convencionales y autoligables — 10/12/2026
Se incorporan seis WebP nuevos de Drive, tres por tratamiento, sin modificar bytes. Hero horizontal con degradado negro original, hero vertical con degradado blanco aprobado, figura interior y ficha del catálogo con su imagen correspondiente. Convencionales deja de ser ficha sin foto; autoligables utiliza el modelo metálico aportado, conservando el texto sobre variantes estéticas. Ocho fichas con imagen, accesos editoriales y contenido intactos, ES/EN/DE. Generador y QA sincronizados. Ilustraciones de modelos dentales, no resultados clínicos.
- assets/media/apel-ort-004-hero-brackets-convencionales-metalicos-movil.webp · 3bfb6b88812053f01b12417110592ae4830cde1f
- assets/media/apel-ort-004-hero-brackets-convencionales-metalicos.webp · b80ed7ac1b193de5b1765b1478f66dc376914702
- assets/media/apel-ort-004-brackets-convencionales-metalicos.webp · 6ed4637280e340a34ccd8343176e79c048ad1cad
- assets/media/apel-ort-005-hero-brackets-autoligables-movil.webp · 9f7420f442498c08fe05693bcd9f1f86b3b4371d
- assets/media/apel-ort-005-hero-brackets-autoligables.webp · bc4ad2aaf1da540da033fc2f115ed1a3151f4e6d
- assets/media/apel-ort-005-brackets-autoligables-metalicos.webp · e5b890445f0ebdbd782278aaa911545141d9d370


## Catálogo — encuadre vertical de brackets metálicos 10/12/2026
Convencionales y autoligables reutilizan sus WebP verticales de hero como fuente responsive de las tarjetas laterales a partir de 1200px. Imagen a toda la altura con object-fit:cover y encuadre centrado sobre el modelo (50% 59%), sin deformación ni franjas blancas. Cuando la tarjeta pasa a disposición apilada se conserva el WebP horizontal de detalle. Solo las dos fichas de catálogo en ES/EN/DE; no se modifican heroes, fotografías originales, contenido ni CTA. Generador, CSS y QA sincronizados.


## Brackets estéticos, linguales y alineadores — 10/12/2026
Nueve WebP de Drive incorporados conservando bytes: hero horizontal y vertical específicos, figura interior y ficha del catálogo para los tres tratamientos. Se mantienen los heroes oscuros desktop y blancos móvil y el texto justificado. Estéticos y linguales usan su imagen vertical en las fichas laterales de escritorio >=1200px, como convencionales/autoligables; cuando se apilan usan imagen horizontal. Alineadores conserva composición horizontal de ancho completo. Las 8 fichas disponen ya de imágenes de la nueva serie. ES/EN/DE; generador y QA sincronizados, sin modificar textos, enlaces ni diseño aprobado. Modelos ilustrativos, no resultados clínicos.
- assets/media/apel-ort-006-hero-brackets-esteticos-ceramicos-movil-centrado.webp · 069b59382c939858d77ec0affb21790a21cdace4
- assets/media/apel-ort-006-hero-brackets-esteticos-ceramicos.webp · ce5af5ccc23f819f36d831ffd9b7120a11e93c48
- assets/media/apel-ort-006-brackets-esteticos-ceramicos.webp · 1d800a2924c1833c3171d09a75642fd76dc2e39d
- assets/media/apel-ort-007-hero-brackets-linguales-movil.webp · f0b81040ddf827d0f8d04961c8200f14fe68708e
- assets/media/apel-ort-007-hero-brackets-linguales.webp · 5397925eff8994afb5fbad90b50a29c2c50cf9a6
- assets/media/apel-ort-007-brackets-linguales.webp · 6c9d85c5bb94c17e3664dabadb044c4d8bb2612e
- assets/media/apel-ort-008-hero-alineadores-transparentes-movil.webp · 3fe82895e4912903c7c0d61ba226551e77f5caa8
- assets/media/apel-ort-008-hero-alineadores-transparentes.webp · fb8711970f962eb8e655d600851bc0e44ddb6832
- assets/media/apel-ort-008-alineadores-transparentes.webp · 18875a247ec623b0a71a8534fa10c6619573655c


## Equilibrio editorial de las fichas de brackets — 10/12/2026
Se amplían autoligables, estéticos y linguales con un segundo párrafo basado en sus fichas clínicas existentes (funcionamiento, selección, adaptación e higiene). Los cuatro tratamientos tienen dos párrafos, sin afirmaciones nuevas de eficacia ni promesas de resultados. Se mantiene convencional intacto. En escritorio >=1200px, las cuatro tarjetas comparten altura de fila; en móvil mantienen altura natural y texto justificado. ES/EN/DE; se conservan fotos, enlaces, CTA y estructura. Generador y QA sincronizados.


## Concepto de tratamiento — columna lateral fija 10/12/2026
Se conserva sticky de toda la columna derecha bajo el encabezado, limitado por el final de la sección. Se reduce verticalmente el espaciado de navegación y ayuda solo en escritorio 901px+ con altura de ventana hasta 1000px, sin eliminar enlaces ni botones ni introducir scroll interno. Objetivos interactivos de 44px. Si una ventana excepcionalmente baja no permite que todo el bloque quepa, conserva desplazamiento natural para no ocultar contenido. Móvil sin cambios. Cálculo de ajuste actualizado tras cargar fuentes, y QA comprueba posición real en dos puntos de lectura y ausencia de recortes. ES/EN/DE.


## Tratamientos complementarios y especializados — 10/12/2026
Maqueta aprobada: hero oscuro escritorio/blanco móvil, introducción editorial, tres familias y cinco prestaciones originales, CTA de cierre. URL y hreflang intactos; nombre del menú actualizado por ruta. Blanqueamiento enlaza APEL Dental, labio/paladar hendido enlaza interdisciplinarios; piercing, apnea y protectores amplían información mediante details nativo sin rutas ficticias. Imagen de blanqueamiento de Drive incorporada; hero utiliza temporalmente foto existente de clínica, las otras cuatro fichas son editoriales sin imágenes hasta recibir originales. Se eliminan promesas de ausencia de riesgos y garantía; oferta vigente pendiente de confirmación clínica, noindex mantenido. ES/EN/DE; traza histórica en JSON y generador reproducible. No se modifican las otras páginas.


## Tratamientos complementarios — nuevas imágenes 10/12/2026
Siete WebP nuevos de Drive conservados byte a byte. Blanqueamiento, piercing y apnea/ronquido usan vertical en tarjeta lateral (>=901px) y horizontal cuando se apilan. Hero general provisional con sonrisa ilustrativa de blanqueamiento (horizontal escritorio y vertical móvil), no como evidencia de resultado clínico. Se mantiene la foto de clínica anterior en assets. Pendientes imagen específica de hero general, protectores deportivos y labio/paladar hendido. No se crean rutas ni se cambian textos clínicos. ES/EN/DE; generador y QA sincronizados.


## Seis páginas editoriales de APEL Ortodoncia — 10/12/2026
18 rutas ES/EN/DE actualizadas sin cambiar URL/hreflang: interdisciplinarios (8 especialidades y situaciones especiales), doctores (dos trayectorias documentadas y enlaces a perfiles), SOS (seis incidencias, prevención y signos de alarma), características (seis aspectos prácticos), filosofía (cinco valores), instalaciones (recorrido con imágenes y recursos clínicos). Se eliminan duplicidades, garantías y afirmaciones absolutas; no se añaden prestaciones. SOS sustituye consejos de corte o manipulación doméstica del alambre por protección temporal y contacto profesional, con fuentes AAO en six-editorial.json. El bloque urgente dirige a atención urgente sin confundir el teléfono de la clínica con un servicio de emergencias. Se mantienen anclas históricas y trazas en archivo. Dos fotografías de doctores de Drive añadidas, resto reutiliza imágenes existentes; hero oscuro desktop y blanco móvil, accesos editoriales y textos justificados. Los doctores cuentan con hero horizontal/vertical; otras páginas reutilizan fotos existentes con encuadre responsive, sin inventar imágenes de espacios. Meta títulos/descripciones, jerarquía, enlaces internos y QA añadidos; noindex del preview intacto. Oferta, credenciales vigentes y traducciones pendientes de validación clínica final; no se muestran avisos de revisión en el cuerpo.


## Refinamiento de las seis páginas y corrección de marca — 10/12/2026
Se elimina #59670b del CSS compartido; el acento de títulos, signos + y decoración usa el verde oficial #c0d72b, y texto pequeño marrón para contraste. Doctores usa Hero-doctores-apel.webp de Drive a ancho completo y su versión móvil, perfiles individuales alternados con retratos actualizados; interdisciplinarios combina directorio abierto y planificación; características incorpora recepción y espera; filosofía alterna valores con fotografías; instalaciones reorganiza su recorrido visual; SOS conserva prioridad de lectura y navegación directa. Sin alterar textos clínicos, rutas ni fotos originales. Generador de seis páginas conserva asignaciones de imagen y QA verifica fotografías y color.


## Interdisciplinarios — composición editorial aprobada 12/12/2026
Tres familias clínicas agrupan las ocho áreas de colaboración, cinco situaciones especiales en bloque destacado, recuperación de interconsultas del Dr. André Apel y CTA específico. Enlaces integrados; sin directorio redundante. Se mantienen URL, anclas, trazabilidad histórica, noindex y ES/EN/DE. Logo, tipografía, verde #c0d72b y sistema de hero existente intactos. Se reutilizan las dos fotografías APEL ya disponibles, sin imágenes ficticias de la maqueta. Sin promesas clínicas ni afirmación de especialidades internas. Generador y QA sincronizados.

## Instalaciones — orden editorial 13/12/2026
Tras rechazo de la retícula asimétrica, se sustituyen los tamaños y alineaciones variables por tres filas de fotografía uniforme 16:10 y texto alineado, con una sola columna en móvil. Los cinco recursos clínicos pasan a filas editoriales sin tarjetas ni destacado arbitrario; se reducen títulos y se eliminan numeraciones decorativas. Se conservan las ocho áreas, textos, fotos reales, anclas, hero, enlaces, CTA, ES/EN/DE y noindex. CSS de assets/v2 idéntico; QA ampliado para proporciones, alineación y solapamientos. Se incorpora a main por petición de preview directo. Validación visual de navegador pendiente; no se declara aprobación clínica ni cierre integral.

## Instalaciones — recursos clínicos y navegación visual 13/12/2026
Se sustituye el listado plano rechazado por tres columnas clínicas (diagnóstico, laboratorio, esterilización) y una franja de higiene y accesibilidad. Iconografía SVG decorativa, verde oficial y fondo neutro del sistema. Dos accesos visuales a galería y características, sin encabezado genérico ni flechas; fotografía histórica de espera. Se conservan textos, anclas, destinos, hero, recorrido y CTA. ES/EN/DE; generador y CSS sincronizados. QA estructural ampliado, revisión visual pendiente.

## Características de la clínica — experiencia del paciente 13/12/2026
Composición aprobada por el usuario antes de implementar. Se diferencia de Instalaciones: introducción centrada en el paciente, dos fotografías históricas uniformes 16:10 con textos de llegada y espera, bloque neutro de cuatro aspectos de atención con iconos lineales y enlaces visuales a Instalaciones y SOS. Se reduce la repetición de inventario físico y se conserva la información específica de transporte, accesibilidad, entretenimiento, internet, higiene, incidencias, diagnóstico e interconsulta. Sin servicios nuevos. CTA específico, hero existente, ES/EN/DE, URLs, anclas, hreflang, noindex y cabecera intactos. CSS publicado y fuente sincronizados; generador y QA ampliados. Revisión visual publicada pendiente.

## Filosofía de nuestra clínica — narrativa editorial 13/12/2026
Composición aprobada antes de implementar. Se conserva hero de los doctores y lema original «La calidad es nuestra pasión». Los cinco valores históricos se presentan en una composición conectada: Ambiente con jardín, Integridad y Responsabilidad en pareja con iconografía, Confianza con retrato del Dr. André Apel, y cierre centrado Disfrutar lo que hacemos. Los cinco párrafos de valores se conservan íntegros, sin nuevos compromisos clínicos. Se integran accesos visuales a doctores y características y CTA específico. ES/EN/DE, URLs, anclas, hreflang, noindex y cabecera intactos. CSS publicado y fuente sincronizados; generador y QA ampliados. Revisión visual publicada pendiente.

## Galería de Ortodoncia — refinamiento fotográfico 13/12/2026
Se preservan las ocho fotografías y su orden, alt, rutas, anclas y CTA. Se sustituye el mosaico desigual por dos columnas de bienvenida y tres de atención clínica; móvil en una columna con miniatura de espera vertical. Ampliación accesible, contador, enlaces de salto y visor oscuro con descripción sincronizada y navegación nativa existente. Recortes solo en miniaturas, imagen completa en visor. CSS y JS fuente/publicado sincronizados; plantilla pública reproducible y QA ampliado. ES/EN/DE; no se modifica galería Dental ni otras páginas. Pendiente revisión visual.

## SOS Ortodoncia — ayuda interactiva 13/12/2026
Composición visual aprobada condicionada a móvil. Se preservan íntegramente los seis consejos, advertencia urgente y prevención, cuatro ilustraciones, anclas y teléfono. Selector de seis incidencias con panel lateral desktop; acordeón vertical móvil con respuesta inmediatamente debajo. Sin JS todos los consejos permanecen visibles. Iconos lineales decorativos, accesos a FAQ e inicio, CTA telefónico. Se conserva hero real existente en lugar de la imagen conceptual. ES/EN/DE; CSS, JS y generador sincronizados. QA ampliado para interacción y geometría; aprobación visual móvil pendiente.

## Color Studio — prototipo independiente 13/12/2026
Se implementa prototipo ES aislado, sin enlace desde el website existente ni modificaciones a las rutas de ligas. SVG original con 12 posiciones, paleta de 12 ejemplos expresamente no confirmados, selección individual directa y por teclado, aplicación total/por arcada, alternancia, reset y descarga SVG. Sin servidor ni dependencias. Se validó la versión de trabajo en Chromium a 320/375/390/768/1024/1440 px, selección táctil emulada, teclado, descarga y fallback sin JS. El acabado sigue siendo ilustrativo; pendiente aprobación gráfica, paleta real, pruebas de Safari/iOS, y posterior integración ES/EN/DE.

## Contacto Ortodoncia — recuperación Google My Maps 13/12/2026
Se recupera el iframe exacto publicado en https://apel-ortodoncia.apelortodoncia.net/contact.html (mid=1TqW2blKYsZxTPWCrVBunQ0Uk4zs). Se añade mapa responsive, carga diferida y acceso directo al mismo recurso en ES/EN/DE; se conserva dirección histórica Av. La Capilla 317, corrigiendo traducción errónea del nombre de la calle. No se toca Dental ni se activan formularios. Cambio limitado al mapa solicitado; rediseño integral de contacto pendiente. Se verificó el título del mapa original, no su marcador ni su renderizado en dispositivo real. Generador actualizado y QA estructural ampliado.

## Contacto Ortodoncia — rediseño integral 13/12/2026
Se sustituye la composición antigua y las tarjetas duplicadas por hero con acceso a solicitud, introducción, dos columnas de contacto/horarios y solicitud de cita, mapa original con dirección. Formulario visible con cuatro campos convencionales desactivados, aviso funcional breve y CTA telefónico real: no existe envío ni recogida de datos. En móvil solicitud primero, campos en una columna, mapa a ancho disponible. ES/EN/DE; se corrigen traducciones erróneas del correo y dirección según fuente ES, no se presume WhatsApp ni redes no verificadas. Se conservan anclas históricas y mapa exacto. Datos históricos pendientes de vigencia; no se confirma cita automática. Fuente y CSS sincronizados, QA ampliado; pendiente comprobación visual en navegador y conexión de formulario en entrega.

## Home Ortodoncia — composición editorial ATREZZO 13/12/2026
Cinco actos en ES/EN/DE. Se retiran InfoBar, tarjetas CareWell redundantes, secuencia sticky antigua y afirmaciones comerciales no confirmadas; se mantienen enlaces reales, anclas, segunda opinión, header/footer/Split y Dental intactos. Recursos de Drive BANNERS/DOCTORES inspeccionados: consulta desktop, retrato móvil y foto conjunta. Nueva foto móvil WebP original; resto reutilizado. Motion opcional en desktop, sin ocultar contenido, reducido respetado. CSS y JS fuente/publicado sincronizados, generador y QA ampliados. Pruebas estáticas de recursos/rutas; navegador final y despliegue pendientes. No se toca Color Studio ni formulario.

## Home Ortodoncia — tratamientos V2
Usuario aprueba composición simétrica y ubicación tras Tu tratamiento, paso a paso. Título centrado, tres fotos de igual relación de aspecto, fondo blanco, tarjetas enlazadas, CTA verde centrado y dos accesos secundarios con iconografía. En móvil una columna sin carrusel. ES/EN/DE y generador sincronizados. Sin cambios en otras secciones. Verificación estática; QA visual pendiente.

## Home Ortodoncia — recursos del paciente V2
Se implementa el bloque aprobado: fondo suave, título centrado, cuatro tarjetas completas con icono, descripción y acción, franja independiente de segunda opinión con CTA a contacto. Cuatro columnas desktop y dos móvil; sin nuevas fotos ni destinos. Se reduce separación desde tratamientos. ES/EN/DE y generador sincronizados. QA visual en navegador pendiente.

## Home Ortodoncia — cierre de tratamientos V3
Se eliminan las dos tarjetas secundarias aisladas. Los mismos enlaces se integran en una única franja de cierre junto al CTA principal, como otras áreas de atención. En móvil CTA y enlaces apilados, área táctil de 44px. ES/EN/DE y generador sincronizados. Sin cambios en destinos ni otras secciones. Validación estática realizada; revisión visual pendiente.

## Home Ortodoncia — fotografías hero 14/12/2026
Por indicación del usuario: apel-007-hero-proporcion-corregida.webp escritorio, doctores apel.webp móvil (verificado SHA idéntico a assets/media/apel-doctores-apel.webp). Originales de Drive sin modificaciones; encuadre y degradado específicos, copy y resto de páginas intactos. ES/EN/DE sincronizados. Pendiente revisión visual del despliegue.

## Equipo de Ortodoncia — directorio editorial 14/12/2026
Se sustituye el directorio histórico duplicado y se elimina del HTML el perfil de plantilla ajeno a la clínica. No se publican nombres de asistentes como plantilla vigente hasta confirmación; no se localizaron retratos individuales en los recursos consultados. Se organizan tres áreas de apoyo a partir de las formaciones históricas (asistencia, higiene/bioseguridad, atención/organización), hero de recepción, acceso a doctores/filosofía y cita. Se conservan las diez anclas y la trazabilidad de los 44 bloques históricos por idioma en staff-editorial.json. Plantilla ES/EN/DE y QA actualizados. La versión nominal definitiva requiere confirmación del personal. No se modifican páginas Dental. Pruebas estáticas; validación visual pendiente.

## Equipo y hero Home — corrección 14/12/2026
Por indicación del usuario se recuperan Maria Flores, Catherine Beltrán y Abigail Valladares, con formación del material histórico y traducciones corregidas. Se mantiene fuera el perfil de plantilla Lynn Lambert. Tres perfiles individuales sin fotos inventadas, anclas originales asociadas a cada persona; no se presume nueva formación ni cambios de cargo. Vigencia y retratos pendientes de cotejo. Home: se elimina el offset heredado de 42% de la columna de imagen, se fija fotografía a ancho y alto completo en escritorio y ancho completo en móvil; se conservan las dos imágenes seleccionadas, proporción mediante object-fit:cover y degradados existentes. CSS fuente/publicado sincronizado; QA visual pendiente. Sin cambios en Dental.

## Ortodoncia — estándar hero full-bleed 14/12/2026
Se auditan familias Home, perfil, equipo, clínica, tratamiento y ayuda/contacto/legal. Se detectan offsets heredados (42% Home y 44% perfil/equipo), variantes contain y reglas responsivas inconsistentes. Se unifica el encuadre mediante CSS al final de las hojas sincronizadas, solo bajo .unit-header-o: visual a ancho/alto completos en desktop, ancho completo de zona fotográfica en móvil, object-fit:cover sin deformación, puntos focales/degradados y fuentes responsive conservados. No se toca Dental ni el portal general. Se añade QA independiente de geometría de 81 rutas a cinco anchos, sin envíos ni servicios externos; la comprobación de contenido fotografiado (rostros/aparatos) sigue requiriendo revisión visual. Pendiente ejecución de pruebas y despliegue.

## Perfil Dr. André Apel — rediseño editorial 14/12/2026
Se sustituye la presentación de CV por hero full-bleed (consulta desktop, retrato móvil), introducción, navegación por seis áreas y bloques editoriales de formación, clínica, docencia, investigación, asociaciones/cursos e idiomas/competencias. Se conservan las 12 anclas y todos los identificadores de fuente, los 15 cursos y las dos presentaciones científicas. Las fechas abiertas se reformulan sin afirmar continuidad; la investigación doctoral no se presenta como título obtenido. Nombres de asociaciones según registro histórico, vigencia no confirmada. Traducciones ES/EN/DE corregidas, generador y QA sincronizados. No se toca Dental ni se inventan credenciales. Validación estática realizada, pendiente revisión visual y vigencia profesional.

## Perfil Dr. André Apel — continuidad editorial V2
Se sustituye la retícula de seis cajas por una lectura vertical y cronológica por capítulos, índice lateral sticky con sección activa y selector compacto sticky en móvil, enlaces anterior/siguiente. Se preservan las 53 referencias y los 12 anclajes históricos, se ordenan los 15 cursos por fechas y se elimina duplicación visible del encabezado de experiencia. Sin modificar hero, fotografías, credenciales ni páginas ajenas. Pruebas estáticas completadas; pendiente verificación de navegador.

## Plantilla común de doctores — 14/12/2026
Se elimina «capítulo» y numeración de navegación. Andrés ES/EN/DE en ambas unidades comparten plantilla, contenido original y navegación persistente, con CTA y enlaces de Dental propios. Sistema CSS y JS preparado para número variable de apartados. Generador de perfiles común doctor-profiles-editorial.json; quedan por incorporar los otros cinco perfiles en la misma intervención. Verificación estática de 53 trazas por ruta.

## Plantilla común de doctores — completada en código
Se incorporan los cinco perfiles Dental restantes (David Argüello, Jaime Fuentes, Minerva Quevedo, Mirna Arévalo y Verónica de Apel) en ES/EN/DE. Junto con las dos rutas de André por idioma: 21 perfiles, seis personas. Se preserva el multiconjunto de trazas por ruta, fotografías reales disponibles y CTA de la unidad. Se corrigen traducciones a partir del contenido ES y fechas abiertas sin declarar vigencia; navegación variable de 2 a 6 apartados, sin numeración ni palabra capítulo. Se añade prueba funcional específica para perfiles a 390 y 1440 px. La validación clínica y visual de encuadres permanece pendiente.


## WEB APEL 004 — continuidad de Ortodoncia, 14/12/2026
HEAD de partida 83e1dd6531e0dc3819e8db318c6362d2a2cc386a: Pages y QA de perfiles satisfactorios. QA hero anterior (61d9857) obtuvo 78/81 rutas a 390 y 1440 px; fallaron las tres galerías al no tener el hero común.
- Galería: hero fotográfico full-bleed estático con una fotografía clínica publicada, título original y acceso al primer grupo. Las ocho fotografías ampliables, sus pies, visor, enlaces y anclas permanecen. No se cambia Dental.
- Preguntas frecuentes: cinco preguntas reales agrupadas en salud/estética/edad y planificación. Se conservan los IDs de fuentes y anclas, original publicado en el archivo editorial; se moderan garantías y asociaciones médicas no demostradas, se retiran marcas/financiación no confirmadas de las respuestas visibles, se conserva orientación sobre aparatos, costes, edad, duración y retención. Acordeón nativo, navegación relacionada, CTA y descripción SEO, ES/EN/DE.
- Pacientes: se reemplaza el menú colapsado y el aviso interno por dos etapas de atención, cuatro accesos a los recursos existentes, enlaces a tratamientos y doctores y contacto. Se reutilizan iconos de Home; no se añaden prestaciones. ES/EN/DE.
- Fuente y HTML publicado sincronizados; estilos comunes idénticos con nuevas reglas limitadas a Ortodoncia. Verificación estática de trazas, anclas, ocho enlaces de galería, noindex y destinos existentes antes del commit. La compilación integral desde el paquete privado y la revisión clínica/visual real quedan pendientes. No se activa el formulario, no se cambia robots ni se integra el prototipo de ligas hasta validación, no se publica una política legal inventada.

## WEB APEL 004 — comprobación y auditoría SEO
El commit 8512d0a supera Pages, QA de doctores y matriz de heroes (81 rutas, 320/390/768/1440/1920px). Se detectó un defecto de SEO en la generación de meta descripción de doctores (cortaba «El Dr.» y «Dr.»); se corrige con tres descripciones completas basadas en la introducción ya publicada y se sincronizan fuentes. Se añade auditoría de solo lectura de las 81 rutas (metadatos, canonical, hreflang recíproco, anclas, enlaces, recursos y noindex) más prueba de 18 casos de navegador de FAQ, Pacientes y Galería. Sin activar envío, indexación o servicios externos. Resultados de la nueva ejecución pendientes; no se declara cierre clínico ni revisión visual humana.

## WEB APEL 004 — depuración de metadatos
Auditoría estática del commit f9b6ee5: 81 rutas, cero errores de recursos, H1, canonical, hreflang recíproco y noindex; prueba de navegador de FAQ, Pacientes y Galería completada con éxito. Se acortan las diez descripciones superiores a 165 caracteres y se completan los tres títulos de contacto. No se modifica contenido clínico. Se retiran tres enlaces internos de revisión sin destino en contacto (ya ocultos por CSS). Registro ortho-seo-overrides.json y aplicador posterior a enriquecimientos; mantener este último paso al reconstruir. Privacidad y ligas quedan excluidas de esta corrección hasta completar sus funciones y contenido.

## WEB APEL 004 — cierre de incidencias internas de revisión
Se eliminan los nueve enlaces #review sin destino restantes (Home, Equipo, perfil André; ES/EN/DE), previamente ocultos por CSS. Se evita regenerarlos en la unidad Ortodoncia pública y el aplicador SEO limpia los enlaces obsoletos tras enriquecimiento. No se modifica Dental ni se eliminan anclas con contenido. QA anterior: 18/18 pruebas de navegador y 81/81 rutas sin errores estáticos. Las únicas advertencias SEO esperadas tras esta corrección corresponden a las tres versiones de Privacidad y Ligas de colores, aún pendientes de su contenido final. No se afirma validación del nuevo commit hasta comprobar su CI.


## APEL DENTAL 001 — Home editorial multidisciplinaria, 14/12/2026
Misma clínica que Ortodoncia, con foco colectivo en sus especialistas. Se sustituye el hero monográfico y secuencia sticky por hero común full-bleed con foto real de sala, seis perfiles equilibrados (primero los cuatro especialistas distintos de los doctores Apel), cuatro familias con enlaces a los doce tratamientos Dental, acceso a Ortodoncia, presentación clínica y CTA de cita. No se modifican perfiles ni otras páginas; se retiran reclamos de financiación y superioridad no confirmados y duplicación del índice. Hero provisional: no se localizó foto conjunta del equipo Dental en los recursos consultados; se usa d-room.webp sin inventar profesionales ni resultados. Se conservan trazas y anclas originales, archivo del HTML histórico, ES/EN/DE, metadatos locales, noindex y destinos reales. CSS compartido sincronizado con reglas específicas Home Dental; generador actualizado. Pendiente inspección visual real, encuadre fotográfico y confirmación de vigencia de oferta y datos. Formularios sin activar. 

## APEL DENTAL 001 — depuración y QA
Se evita repetir el lema en la introducción de especialistas y la fotografía de sala en clínica: se reutiliza la recepción real de la misma clínica. Se añade prueba Chromium de las tres homepages a cinco anchos (hero, desbordamiento, seis perfiles, doce tratamientos, acceso cruzado, retratos y capturas completas). Verificación estática previa: 34 referencias locales por idioma, todas existentes; 6 perfiles y 4 familias por idioma, noindex intacto. Ejecución de navegador pendiente.

## APEL DENTAL 001 — Home V2, dirección editorial 14/12/2026
Usuario rechaza composición de tratamientos tipo directorio y establece que los doctores Apel deben encabezar siempre las listas. Se da protagonismo equivalente a André y Verónica en primera fila de dos, los otros cuatro en una segunda fila; se mantienen todos los perfiles y trazas. Tratamientos pasa a catálogo visual editorial de cuatro fotos proporcionadas, sin bordes exteriores, títulos y accesos individuales con signo +, CTA verde centrado y bloque ilustrado de Ortodoncia. Prevención usa foto histórica educativa; estética usa ilustración de sonrisa ya publicada; rehabilitación y especializados usan fotografías contextuales de instalaciones verificadas, provisionales hasta tener imágenes específicas, sin representar procedimientos. Desktop cuatro columnas, tablet dos y móvil una. ES/EN/DE, fuente/HTML/CSS sincronizados. Se amplía QA de fotos y orden profesional. No se toca Ortodoncia ni fichas de doctores. Validación visual pendiente.

## APEL DENTAL 002 — catálogo y 13 tratamientos (14/12/2026)
Por petición expresa se trabaja el menú completo, no Home ni perfiles. Se adapta la plantilla editorial de Concepto de Ortodoncia: hero full-width, introducción, secciones informativas específicas, FAQ nativas, directorio lateral con relacionados y acceso completo desplegable, cierre de cita. Catálogo usa la composición ATZ ya aprobada con agrupación original Estética dental, prestaciones directas de Odontología integral y enlace específico de Ortodoncia. Se conservan 42 URLs, ES/EN/DE, todas las anclas históricas y referencias a bloques fuente; el HTML histórico público queda archivado en JSON, no se confunde la igualdad de IDs con igualdad textual. Textos enriquecidos a partir del contenido existente, prudencia clínica contrastada con NHS/AAPD; se retiran garantías, plazos absolutos y afirmaciones de riesgo cero. Se conservan los temas de prótesis, materiales de coronas, implantes, cirugía, odontopediatría y sedación sin introducir prestaciones. Disponibilidad de equipos/protocolos, condiciones comerciales y vigencia clínica requieren confirmación. Blanqueamiento, ortodoncia y atención infantil tienen imágenes existentes; otras fichas usan escenas reales de clínica como referencia provisional y el catálogo usa fichas editoriales sin fotos específicas cuando no existen. Se comprueba antes de integrar la correspondencia exacta de IDs, anclas y existencia de enlaces/medios de los 42 documentos. QA estática y Chromium a cinco anchos incorporada, resultados pendientes. No se modifica la Home ni los perfiles ni Ortodoncia. Sin envío de formularios, indexación ni cambio de dominio. No se ha ejecutado el rebuild privado.

## Dental — restauración de la página general según ZIP original (14/12/2026)
Se verifica el ZIP aportado: tratamientos.html contiene exactamente diez contenidos (aparatos removibles, funcionales, cuatro tipos de brackets, férulas, blanqueamiento, piercing y apnea/ronquido). Se reemplaza la interpretación anterior de 13 tarjetas por reutilización directa de las composiciones, imágenes y contenido ES/EN/DE de aparatos y tratamientos complementarios de Ortodoncia, con enlaces a las fichas existentes y sin duplicar subpáginas. Se conserva el hero, metadatos actualizados, todas las anclas y trazas de la fuente Dental. El menú estático ya contiene el orden original y los cinco subenlaces de estética dental, y los doctores Apel figuran primero. No se toca Home ni perfiles ni Ortodoncia. No se usan referencias de terceros. Las trece fotografías originales del ZIP se preparan en WebP; integración de medios pendiente de verificar transferencia. QA catálogo actualizada a diez temas originales.

## Dental — imágenes originales integradas
Las 13 fotografías históricas de 848 × 518 se extraen directamente del ZIP entregado por el usuario, se convierten a WebP de calidad 90, sin recortar ni modificar su composición, y se importan comprobando cada SHA Git respecto al archivo convertido. Las 39 fichas contienen una fotografía original por tratamiento. Se mantienen los heroes de Ortodoncia y Blanqueamiento aprobados, incorporando la foto histórica en su contenido editorial; el resto usa la foto original como hero provisional, y Odontología infantil mantiene adicionalmente la foto educativa existente. No se buscan imágenes externas. Los recursos históricos se consideran ilustrativos, no fotografías confirmadas de pacientes o resultados. El catálogo reutiliza imágenes ya trabajadas en Ortodoncia. Se retira el workflow temporal de recuperación remota, que no localizó el src original, al haberse transferido los archivos directamente del ZIP. Se conserva el manifiesto de hashes originales. Pendiente aprobación visual y clínica final de las páginas. 

## APEL Dental — encabezado aprobado
Tratamientos queda como enlace directo; Estética dental (cinco fichas) y Especialidades (ocho fichas) son desplegables independientes; Clínica, Especialistas y Contacto completan la barra. El logo enlaza al inicio, CTA independiente y cambio de unidad en utilidad. Los doctores Apel siguen encabezando el equipo. ES/EN/DE; se mantienen rutas, contenidos, anclas y diseño de Ortodoncia. Se reemplaza la dependencia por posición del encabezado Dental en JavaScript por identificadores semánticos. QA estática y responsive añadida; revisión final pendiente.

## APEL Dental — continuidad de tratamientos
Aprobada la navegación autónoma. Se crean nueve fichas localizadas (27 rutas), sin añadir opciones al encabezado; blanqueamiento mantiene su ficha original. Las siete fichas de aparatología reutilizan íntegramente el contenido editorial de Ortodoncia, sus imágenes y composición; sus canonicals apuntan a la fuente especializada y las alternancias de idioma del encabezado siguen dentro de Dental. Piercing y apnea/ronquido reutilizan únicamente la información e imágenes existentes, con canonical propia. Enlaces de citas, catálogo y tratamientos relacionados permanecen dentro de Dental. Las 13 fichas originales, el encabezado aprobado y Ortodoncia permanecen intactos. Se actualiza generador y auditoría (108 rutas Dental, 69 tratamientos localizados). Sin imágenes externas ni afirmaciones clínicas nuevas; noindex del preview conservado.
