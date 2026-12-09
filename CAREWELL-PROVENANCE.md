# CareWell adaptation — provenance

- ATREZZO library: ATZ-WEB-010 / v1, package Git blob d6b54f2e44b607a71ff25fde1b28d3dd0ab1d4d5 (508390 bytes).
- Upstream: https://github.com/codespanda/carewell-clinic/tree/9de36da036699f910cee51e8af37667535c081cd .
- Source studied: Navbar.jsx, Hero.jsx, Home.jsx, shared.jsx, InfoBar.jsx, ServicesGrid.jsx, Doctors.jsx, WhyChoose.jsx, CtaBanner.jsx, ServiceDetail.jsx, button.jsx and index.css. Adaptation is static HTML/CSS/JS, not a new React router; retains native APEL routes and all source block IDs. First cycle only.
- License: library README reports upstream documentation declares MIT, but pinned repository lacks independent LICENSE; see https://github.com/atrezzostudiosv-spec/atrezzo-repositorio/tree/main/websites/templates/ATZ-WEB-010/v1 for provenance and license material. No demonstration photos, names, sample medical data, prices or claims imported.
- Raleway original variable TTF: https://github.com/google/fonts/tree/main/ofl/raleway . Unmodified font file, SIL OFL 1.1 notice alongside both copies.
- No clinical content or patient media added. No DNS or form submission changes. Preview remains unchanged until browser QA.

Second adaptation: actual static DOM compositions based on PageHero, InfoBar, ServiceDetail, ServicesGrid and DoctorCard; shared responsive gallery, FAQ, contact, and footer layout. No demo data or external media. The contact/appointment source markup has no form fields in this checkout; form preparation remains outstanding pending field inventory. Browser QA and full editorial reconciliation are not claimed.

Contact visual mockup: nine localized pages now show a disabled four-field layout, a provisional design decision rather than a statement of original form requirements. No collection, network action, or personal data handling. 
