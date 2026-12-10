# SHOW OS CAMPUS — Academia técnica beta · v1.10

Plataforma de capacitación operativa para técnicos de vídeo, pantallas LED, procesado, playback, fibra óptica, redes y reparación electrónica.

## Arquitectura
- Web estática: IONOS, con `index.html`, `app.js`, `campus-data.js` y `styles.css`.
- API de cuentas, expediente y tutor: Cloudflare Worker en `cloudflare/worker.js`.
- Base de datos: Cloudflare D1 `showos-campus-db`, binding `DB`.
- Validación del progreso: `cloudflare/progress-schema.mjs`.
- Agente local de formación: runtime independiente en `native-agent/`, sin dependencia obligatoria de TinyFish.

## Contenido académico
- 7 cursos, 34 unidades y 102 clases guiadas.
- Las guías tienen objetivo, explicación, pasos de trabajo, errores frecuentes, pregunta/respuesta, práctica, evidencia, criterio de aceptación y referencia documental.
- Cursos: Ingeniería LED; NovaStar H9/NovaLCT; Analog Way Aquilon C+; Dataton WATCHOUT/WATCHPAX; fibra óptica/CVT4K; taller de reparación LED; diseño técnico integral de festival.
- El material es beta escrita. No sustituye docente, vídeos, hardware, prácticas supervisadas, revisión técnica final ni evaluación presencial.
- Los 1.500 € son un precio objetivo de diseño, no una tarifa comercial ni una matrícula abierta.

## Cuenta y progreso
- Roles previstos: alumno, profesor, técnico evaluador y administrador.
- Login, registro de alumno con código de invitación, sesión Bearer y endpoints de expediente están conectados en el frontend.
- El token se guarda en `sessionStorage`, no en `localStorage`.
- El progreso por lección se sincroniza con D1 mediante `/api/progress`.
- La migración SQL está en `cloudflare/migrations/0001_accounts_progress.sql`. Debe inspeccionarse y aplicarse de forma manual antes de desplegar cuentas; no se ha aplicado desde esta rama.
- El diploma sigue siendo una vista previa. No hay todavía flujo completo de evidencias, revisión docente, evaluación final persistente ni certificado verificable.

## IA y privacidad
- El tutor utiliza Cloudflare Worker y OpenAI Responses API; requiere secreto y puede tener coste.
- El modo de catálogo, estudio y progreso no necesita invocar el tutor.
- El agente local de Academy expone capacidades de investigación y simulación por rol; no controla equipos físicos ni cambia notas o certificados.
- No hay OAuth de Google/LinkedIn configurado.

## Desarrollo y validación
- `node --check app.js`
- `node --check cloudflare/worker.js`
- `node --test cloudflare/progress-schema.test.mjs`
- `node --test cloudflare/academy-content.test.mjs`
- `node --test native-agent/core/agent-core.test.mjs`
- `node --test native-agent/storage/sqlite-store.test.mjs`
- `node --test native-agent/browser/browser-service.test.mjs`

## Publicación
Consulta [DEPLOY.md](DEPLOY.md). La publicación está separada:
1. Migración manual D1, tras revisar esquema y respaldo.
2. Despliegue del Worker.
3. Publicación de los cuatro activos estáticos en IONOS.

Esta rama no está publicada en producción. Los PRs permanecen en revisión y no se han fusionado.
