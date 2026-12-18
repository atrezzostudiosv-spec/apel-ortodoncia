# APEL Dental + APEL Ortodoncia — auditoría de entrega

**Fecha:** 18 de diciembre de 2026  
**Estado:** preview técnico publicado; **NO autorizado todavía para producción**.  
**Repositorio:** https://github.com/atrezzostudiosv-spec/apel-ortodoncia  
**Preview:** https://atrezzostudiosv-spec.github.io/apel-ortodoncia/  
**Prueba reproducible:** \`python v2/qa_release_audit.py\` / GitHub Actions «APEL — full release audit (staging)».

## 1. Alcance y resultados observados

- **194 documentos HTML**: 108 Dental (36 ES, 36 EN, 36 DE), 81 Ortodoncia (27 por idioma), tres portales de entrada y dos prototipos auxiliares (/connect/ y /prototipos/color-studio/).
- **0 referencias internas a archivos o CSS rotas** en la auditoría estática.
- **787 instancias de imágenes HTML verificadas**, sin elementos \`img\` carentes del atributo \`alt\` (esto no prueba la calidad estética de cada fotografía).
- **Portal**: encabezado H1 accesible en las tres versiones, sin agregar texto visible ni alterar la composición 50/50.
- **Dental**: footer institucional paralelo al de Ortodoncia, con cuatro columnas, logo original, redes, tratamientos, clínica, teléfonos y acceso a información para citas. ES/EN/DE y tres resoluciones comprobadas. La dirección exacta se omite deliberadamente por conflicto documental.
- **Ortodoncia**: navegación, hero, perfiles y scroll-reveal siguen sujetos a las baterías de QA existentes.
- **APEL Connect**: solo demo con datos ficticios y localStorage; sin agenda central, envíos reales, autenticación de recepción ni WhatsApp operativo.

**Alcance de esta auditoría:** fuente publicada, navegación/enlaces/recursos y pruebas automatizadas de las áreas cubiertas. No equivale a una revisión visual humana de las 192 páginas clínicas, a una prueba real de recepción de formularios, a una revisión médica o legal, ni a mediciones Lighthouse del dominio definitivo.

## 2. Bloqueos antes de pasar a producción

| Prioridad | Área | Hallazgo verificable | Acción que desbloquea |
|---|---|---|---|
| P0 | Política de privacidad | Seis páginas legales contienen un texto provisional. | Texto legal definitivo y datos reales del responsable de tratamiento, revisados por APEL. |
| P0 | Contacto | La fuente de Ortodoncia indica **Av. La Capilla 317**; la fuente histórica Dental muestra **Edificio Torino, Av. La Capilla 318**. | Confirmar dirección exacta de cada unidad, horario oficial, teléfonos y canal de citas. |
| P0 | Reservas/formularios | Seis formularios publicados son de revisión; no se ha probado envío extremo a extremo. APEL Connect es prototipo. | Decidir una reserva telefónica/WhatsApp atendida por personal como salida inicial, o activar una agenda auténtica con backend, roles, disponibilidad y pruebas de privacidad. No mostrar disponibilidad ficticia. |
| P0 | Aprobación editorial | La información clínica y las biografías parten de fuentes históricas; EN/DE todavía precisan aprobación. | APEL valida servicios realmente ofrecidos, títulos profesionales y traducciones finales. |
| P0 | Dominio | GitHub Pages es el preview, no se ha confirmado destino final ni mapa de URLs heredadas. | Confirmar dominio, responsable DNS y política de redirecciones 301. |
| P1 | SEO producción | 194 páginas con \`noindex\`; \`robots.txt\` tiene \`Disallow: /\`. | Mantener esto **hasta** aprobar dominio y publicación; entonces activar indexación en el build final. |
| P1 | SEO/compartición | 192 canónicas relativas; no hay \`sitemap.xml\` de producción ni Open Graph en las 194 páginas. | Emitir URLs absolutas, \`hreflang\`, \`sitemap.xml\`, OG title/description/image, robots y validar Search Console en el dominio final. |
| P1 | Limpieza editorial | Hay lenguaje de revisión en el HTML fuente de 105 páginas; en el preview parte se oculta con CSS/JS. Seis páginas de contacto exponen una advertencia sobre teléfono histórico. | Retirar etiquetas y notas provisionales **del HTML final**, después de validar los datos, no solo ocultarlas. |
| P1 | Fotografía Dental | Las cuatro tarjetas de familias de tratamientos utilizan fotografías actuales/reutilizadas; el usuario está preparando maestras específicas. | Sustituir tras aprobación por imágenes WebP dedicadas (maestra 1600×1200 px, recorte móvil 16:10) y verificar focal points. |
| P1 | Prototipos auxiliares | \`/connect/\` y \`/prototipos/color-studio/\` son demos accesibles en el repo público, con noindex. | Definir su inclusión o exclusión en el despliegue definitivo y autenticar cualquier futura vista con datos reales. |
| P2 | Rendimiento y accesibilidad | Existen pruebas de viewport y navegación, pero no se ha certificado WCAG ni Core Web Vitals en el dominio definitivo. | Ejecutar Lighthouse, navegación teclado/lector, contraste, lazy loading, zoom y pruebas reales iOS/Android antes del corte. |
| P2 | Social/operación | El proyecto enlaza redes de APEL existentes; el responsable de atención y sus horarios no se han vuelto a certificar con la clínica. | Confirmar perfiles, canal de soporte y responsable de mantenimiento. |

## 3. Decisiones y datos mínimos requeridos de APEL

1. **Datos corporativos para privacidad** y aprobación de la política (identidad jurídica, contacto, finalidades, conservación, proveedores y canal de derechos).
2. **Ubicación, horarios y teléfonos** definitivos de Dental y Ortodoncia, en especial la discrepancia 317/318; confirmar si 6006-1230 atiende citas o WhatsApp.
3. **Canal real para solicitudes de cita** que quedará visible al lanzamiento; si se elige APEL Connect, aprobar agenda, usuarios autorizados, protección de datos, hosting y costos de Meta.
4. **Dominio definitivo**, acceso DNS y criterio de redirección de URLs antiguas.
5. **Aprobación clínica y lingüística** de los textos ES/EN/DE; cuatro imágenes finales para tarjetas Dental.

## 4. Secuencia de publicación tras las aprobaciones

1. Integrar datos, textos y fotografías confirmados. Sustituir política provisional.
2. Probar todos los puntos de contacto usando datos de prueba autorizados, sin enviar información real de pacientes durante la revisión.
3. Construir versión definitiva sin etiquetas de revisión; excluir prototipos no aprobados.
4. Configurar dominio HTTPS, enlazado, metadata OG, canonical, hreflang, sitemap y robots/indexación.
5. Verificar redirecciones 301, URLs, formularios, 404, accesibilidad y rendimiento en producción.
6. Obtener visto bueno visual y clínico de APEL, publicar y comprobar búsqueda/medición.

**Regla de seguridad:** no migrar, crear ni enviar datos clínicos reales desde GitHub Pages. No alojar credenciales Meta, Supabase ni secretos en el repositorio público. Mantener \`noindex\` en la revisión.

**Fuentes de la discrepancia de direcciones:**
- https://apelortodoncia.net/contact.html (Ortodoncia, 317).
- https://www.apeldental.apelortodoncia.net/contact.html (Dental histórico, 318).

**Auditoría estática de referencia:** GitHub Actions, workflow «APEL — full release audit (staging)», ejecución inicial 50266888383, reevaluado tras añadir H1 al portal.
