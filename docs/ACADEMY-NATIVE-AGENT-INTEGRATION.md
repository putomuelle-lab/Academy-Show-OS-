# SHOW OS Academy — integración Native Agent

**Producto:** SHOW OS TINYFISH · BY MUELLE  
**Estado:** diseño de integración; independiente del despliegue y backend de SHOW OS.

## Objetivo
Incorporar un agente de investigación y automatización a Academy para ayudar a profesores, alumnos, evaluadores y administradores, con permisos separados y evidencia de cada práctica.

## Roles
- Alumno: investigar documentación pública, ejecutar prácticas simuladas y solicitar ayuda.
- Profesor: crear prácticas, guías y escenarios; revisar resultados.
- Técnico evaluador: evaluar evidencias y emitir resultados autorizados.
- Administrador: gestionar integraciones, políticas, usuarios y auditoría.

## Módulos
1. Tutor con fuentes: respuestas técnicas citadas y diferenciación entre dato verificado, hipótesis y dato desconocido.
2. Browser Lab: navegación en sitios de fabricante permitidos, lectura de manuales y extracción de datos técnicos.
3. Simulator Agent: ejercicios guiados y simulación sin conexión a hardware real.
4. Equipment Assistant: búsqueda por fabricante/modelo/firmware, manuales, protocolos, perfiles y compatibilidades.
5. Practice Builder: escenarios, pasos, fallos inyectados y rúbricas.
6. Evidence Review: evidencias, trazabilidad y evaluación humana cuando corresponda.

## Límites
- El agente no concede certificados oficiales ni aprueba automáticamente competencias críticas.
- No inventa pinouts, tensiones, potencias, límites térmicos, firmware ni compatibilidades.
- No ordena operaciones peligrosas ni ejecuta cambios en equipos de directo.
- Las prácticas de control comienzan en simulación; las conexiones físicas requieren laboratorio, modelo exacto, documentación oficial y supervisión competente.
- El progreso y expediente se modifican exclusivamente mediante endpoints autorizados.

## Integración técnica
- Consumir contrato versionado de Native Agent por API autenticada.
- Mantener D1/Worker y despliegue IONOS propios de Academy.
- No copiar tokens, sesiones ni secretos desde SHOW OS.
- Aplicar RBAC, rate limits persistentes, auditoría y límites de uso por alumno.
- Las llamadas a herramientas deben identificar usuario, rol, curso, práctica y scope autorizado.

## Entrega de la beta
La beta se acepta cuando el tutor cita fuentes, Browser Lab opera en allowlist, las prácticas son reproducibles, los permisos por rol pasan tests y las acciones sensibles quedan bloqueadas o requieren aprobación. No desplegar en producción sin pruebas del Worker y del frontend.
\n\n## Integración inicial añadida a la rama\n\nLa rama incorpora el mismo runtime y contrato que SHOW OS, una política RBAC alineada con los roles reales `student`, `professor`, `evaluator` y `admin`, y el panel Academy para consultar permisos. El Worker expone `GET /api/agent/health` (estado de la base) y `GET /api/agent/capabilities` (requiere sesión Bearer válida y devuelve solo capacidades del rol). Estas rutas son de descubrimiento/solo lectura; no ejecutan acciones ni controlan equipos. CI comprueba las pruebas del runtime y la sintaxis de app.js y Worker.\n