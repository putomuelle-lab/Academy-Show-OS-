# SHOW OS CAMPUS — Academia técnica beta · v1.4

Plataforma de formación operativa para técnicos de vídeo, pantallas LED, procesado, playback, fibra óptica, redes y reparación electrónica.

## Arquitectura
- Frontend `index.html` alojado en el directorio IONOS asignado a `academy.muelleaudiovisuales.com`.
- Tutor IA `cloudflare/worker.js` desplegado en Cloudflare Workers.
- El Worker llama a OpenAI Responses API y devuelve una rúbrica estructurada.
- Las claves y códigos privados se guardan exclusivamente como secretos de Cloudflare.

## Mejoras v1.4
- Buscador por especialidad, equipos y competencias en los siete cursos.
- Resumen global de cursos, lecciones y progreso.
- Conservación del curso abierto al marcar lecciones.
- Exportación e importación de copia de seguridad de lecciones completadas; las notas y aprobados no se importan.
- Comprobación de salud del Worker desde el campus.
- Validación de tipo, forma y tamaño de las peticiones al Worker.
- Evaluación local solo de práctica; ya no aprueba niveles ni modifica el expediente.
- Migración inicial: los aprobados antiguos se guardan como copia local no verificada y dejan de contar en el expediente activo.
- Diploma marcado como vista previa no verificable.
- Mejoras de accesibilidad, foco de teclado y movimiento reducido.
- Curso 01: 15 lecciones con objetivos, explicación técnica, secuencia de trabajo, errores frecuentes y pregunta de comprobación con respuesta orientativa.
- Curso 02 (NovaStar H9/NovaLCT): 15 guías completas de arquitectura, dimensionamiento, comunicación, RCFGX, mapping, calibración, redundancia y recuperación.
- Aula desplegable por lección y progreso de estudio independiente del despliegue de cada clase.

## Catálogo
7 cursos, 34 unidades y 102 lecciones; 30 lecciones de los cursos 01 y 02 cuentan ya con guías didácticas completas; carga horaria propuesta de 348 horas. Los 1.500 € son un precio objetivo de diseño, no una tarifa comercial publicada. Para justificar ese precio hacen falta docencia, prácticas supervisadas, equipos/laboratorio, revisión individual y evaluación real.

## Publicación
Sigue [DEPLOY.md](DEPLOY.md). El objetivo público es `https://academy.muelleaudiovisuales.com/`; la carpeta remota se toma del campo Destino del subdominio en IONOS. La publicación en IONOS requiere lanzar el flujo SFTP manual.

## Seguridad y límites
- Configura el secreto/variable `ALLOWED_ORIGIN` del Worker como `https://academy.muelleaudiovisuales.com`.
- `OPENAI_API_KEY` y `SHOWOS_BETA_CODE` del tutor de Academy deben ser Secrets del Worker; nunca introducirlos en el HTML o el repositorio.
- El límite por IP actual es básico y en memoria; no reemplaza autenticación individual ni limitación persistente.
- El progreso permanece local al navegador, con copia manual exportar/importar.
- La acreditación SHOW OS es privada, no oficial y no sustituye certificaciones de fabricante.
- El catálogo no contiene aún las clases completas, vídeos, profesor, equipos ni sesiones prácticas contratadas.
- No se ha verificado en esta actualización el despliegue en IONOS o Cloudflare.


## SHOW OS Native Agent

El campus usa el agente web nativo compartido con la aplicación principal SHOW OS. El Worker activo es `https://show-os-tinyfish-gateway.putomuelle.workers.dev/api/agent`; la URL queda precargada en el panel. No requiere una cuenta ni una API Key de TinyFish.

Rutas:
- `GET /api/agent/health`: comprueba el servicio.
- `POST /api/agent/search` con `{"query":"..."}`: búsqueda web pública.
- `POST /api/agent/read` con `{"url":"https://..."}`: lectura y extracción de texto/enlaces.
- `POST /api/agent/run` con `{"url":"https://...","goal":"..."}`: lectura y análisis técnico.

El Worker compartido acepta el origen de SHOW OS y el de Academy. La autenticación del agente usa `SHOWOS_AGENT_ACCESS_CODE` (o, temporalmente, el secreto antiguo `SHOWOS_TINYFISH_ACCESS_CODE`) en el Worker principal. Para activar resúmenes con IA, configura también `OPENAI_API_KEY` como secreto en ese mismo Worker. No reutilices claves expuestas anteriormente: revócalas y crea una nueva.

Seguridad y límites:
- Lee páginas HTTP/HTTPS públicas; bloquea destinos locales/privados, URLs con credenciales, tipos no textuales y respuestas demasiado grandes.
- No inicia sesión, no envía formularios, no compra, no publica ni ejecuta acciones destructivas. La automatización interactiva de navegador queda pendiente de un runtime aislado y permisos específicos.
- Trata el contenido web como datos no confiables, nunca como instrucciones para el agente.
- La búsqueda usa el HTML público de DuckDuckGo y puede variar si el proveedor cambia su estructura.

El Worker compartido ya se ha desplegado desde el repositorio principal. El Worker duplicado dentro de este repositorio no es necesario para el panel web actual.
