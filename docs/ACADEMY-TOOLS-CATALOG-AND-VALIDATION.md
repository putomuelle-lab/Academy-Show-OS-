# SHOW OS Academy — catálogo funcional y validación

**Rama:** `feature/academy-native-agent-20261209`  
**Estado:** beta de formación; no equivale a una certificación oficial ni a una plataforma de control de hardware.

## 1. Herramientas y contenidos existentes

| Herramienta / área | Estado observado en el código | Qué hace | Qué falta para considerarla terminada |
|---|---|---|---|
| Itinerario Video & LED Technician | Contenido implementado en `campus-data.js` | Cinco niveles progresivos, objetivos, lecciones, referencias, evidencias y errores críticos | Revisar cada referencia técnica contra revisión/firmware, ampliar pruebas y control editorial |
| Casos prácticos por nivel | Contenido implementado | Cinco escenarios de diagnóstico y operación, desde panel LED hasta rider integral | Motor de escenarios con variantes, rúbrica reproducible y trazabilidad por intento |
| Tutor IA | Endpoint de Worker existente | Recibe contexto y respuesta del alumno y devuelve evaluación estructurada con criterios de seguridad | Pruebas adversariales, observabilidad, cuotas, manejo de indisponibilidad y evaluación de calidad |
| Expediente y progreso | Frontend y API de cuentas/progreso existentes | Guarda puntuaciones, aprobados y avance de cursos para usuario autenticado; hay copia local/importación | E2E multiusuario, recuperación, auditoría de cambios y consistencia entre dispositivos |
| Evaluaciones | Motor de evaluación presente | Umbral de aprobación y criterios críticos de seguridad | Banco de preguntas versionado, intentos, revisión del evaluador y pruebas de regresión |
| Diccionario técnico | Datos didácticos incorporados | Terminología de vídeo, LED, fibra, red y taller | Procedencia, versión, enlaces y revisión de términos |
| Catálogo de equipos | Datos didácticos incorporados | Equipos y componentes con función, conectores, flujo, fallos, límites y documentación | Normalización por fabricante/modelo/variante/firmware, evidencias de procedencia y estado de validación |
| Certificado interno | Vista de certificado imprimible | Genera una vista de acreditación privada tras completar el itinerario | Emisión autorizada, identidad verificada, ID único, firma y verificación QR; no presentarlo como título oficial |
| SHOW OS Native Agent | Fundación integrada en rama | Contrato compartido, política de capacidades por rol, browser read-only y servicio local auditado | Pairing, instalación aislada, puente UI/Android y pruebas E2E |
| Browser Lab | UI y servicio local de lectura | Lectura de documentación pública autorizada sin formularios ni descargas | Pairing seguro, allowlist administrable, sandbox y egress filtrado |

## 2. Roles y límites

- **Alumno:** investigación pública, lectura, simulación y entrega de evidencias.
- **Profesor:** creación de prácticas y revisión docente dentro de sus permisos.
- **Evaluador:** revisión de evidencias y emisión de evaluación conforme al proceso.
- **Administrador:** configuración, gestión de usuarios y auditoría.

La consulta de capacidades del agente en el Worker es de solo lectura. El alumnado no debe controlar equipos físicos ni modificar notas/certificados mediante el agente.

## 3. Especialidades técnicas cubiertas

- LED: módulos, cabinets, receiving cards, scan, mapping, .rcfgx/.rcfg, NovaLCT, NovaStar H9 y CVT4K.
- Vídeo: Aquilon C+, EDID, cadencia fps/Hz, procesado y continuidad de señal.
- Media servers: WATCHOUT 7, WATCHPAX, nodos, sincronía y reproducción.
- Fibra y redes: SFP, LC, OM3/OM4, presupuesto óptico, VLAN, multicast, IGMP y NTP.
- Taller: ESD, SMD, continuidad y límites de seguridad.
- Diseño integral: rider, Main/Backup, potencia, óptica, patch y plan de pruebas.

## 4. Reglas de calidad

1. Toda especificación debe asociarse a fabricante, modelo, variante, revisión y firmware cuando corresponda.
2. Distinguir contenido formativo de procedimiento autorizado de trabajo.
3. No inventar valores de tensión, potencia, carga, scan, driver IC, ópticas ni límites de enlace.
4. Cada evaluación debe conservar versión de rúbrica, entrada, resultado y evidencia necesaria.
5. Los certificados son privados y no oficiales; no emitirlos hasta validar identidad y expediente.
6. Los datos locales y cloud deben reconciliarse sin sobrescribir progreso válido.
7. Probar roles alumno/profesor/evaluador/admin con cuentas separadas y comprobar denegaciones.
8. Ninguna herramienta educativa debe habilitar cambios en un equipo de directo sin permisos, confirmación y ensayo autorizado.

## 5. Gaps de beta a producción

- Revisión técnica de todas las fichas y enlaces del catálogo, con fecha de revisión y procedencia.
- Pruebas E2E de registro, login, recuperación, progreso, tutor, evaluaciones y exportación/importación.
- Política de retención y auditoría para conversaciones/evidencias del alumnado.
- Protección de secretos y revisión de la configuración de seguridad de Supabase/Cloudflare.
- Pairing seguro entre Academy, servicio local y Companion Android.
- Backup, restore y rollback ensayados para D1, frontend y ficheros de cursos.
- Accesibilidad, responsive y pruebas en Android real.

## 6. Publicación

No fusionar ni desplegar la rama hasta que los flujos críticos pasen CI y staging, las advertencias de seguridad estén resueltas y exista un plan de rollback. Los protocolos enumerados son objetivos de integración, no una lista de drivers certificados.
