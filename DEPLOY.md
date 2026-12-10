# SHOW OS CAMPUS — publicación y configuración beta v1.10

## Arquitectura actual

- Web estática en IONOS: `index.html`, `app.js`, `campus-data.js` y `styles.css`.
- API de cuentas, progreso y tutor en Cloudflare Worker: `cloudflare/worker.js`.
- Validador de progreso compartido: `cloudflare/progress-schema.mjs`.
- Base de datos Cloudflare D1: `showos-campus-db`, binding `DB`.
- Dominio objetivo: `https://academy.muelleaudiovisuales.com/`.

La interfaz carga primero `campus-data.js` y después `app.js`. No publiques solo el HTML: el flujo SFTP debe transferir los cuatro activos estáticos y verificar su SHA-256.

## Antes de desplegar cuentas y sincronización

El Worker necesita las tablas D1 `users`, `sessions`, `progress` y `account_login_attempts`. La migración idempotente está en:

`cloudflare/migrations/0001_accounts_progress.sql`

1. En Cloudflare Dashboard → D1 → `showos-campus-db`, inspecciona el esquema actual y conserva una copia antes de modificar una base existente.
2. Si faltan estas tablas, ejecuta el workflow manual **Apply Academy D1 schema migration** desde la rama revisada. Escribe exactamente `APPLY D1 MIGRATION` en la confirmación.
3. No ejecutes la migración sobre una base con un esquema distinto sin comparar antes sus columnas, índices y relaciones. El workflow no se ejecuta automáticamente.
4. Comprueba en D1 que las tablas e índices existen. Esta migración no crea usuarios ni cambia las credenciales existentes.

El repositorio no ha aplicado esta migración a producción desde esta rama.

## Secretos y variables de Cloudflare

En Workers & Pages → `tutor-showos` → Settings → Variables and Secrets:

| Nombre | Tipo | Uso |
|---|---|---|
| `OPENAI_API_KEY` | Secret | Tutor IA mediante Responses API |
| `SHOWOS_BETA_CODE` | Secret | Acceso privado al tutor |
| `ADMIN_SETUP_KEY` | Secret | Bootstrap de la primera cuenta administradora |
| `STUDENT_INVITE_CODE` | Secret | Código de invitación para registros de alumnos |
| `OPENAI_MODEL` | Text | Modelo habilitado para el proyecto |
| `ALLOWED_ORIGIN` | Text | `https://academy.muelleaudiovisuales.com` |

El binding D1 `DB` debe apuntar a `showos-campus-db` según `wrangler.jsonc`. Nunca guardes claves en HTML, JavaScript, GitHub commits o capturas.

El tutor IA usa una API externa y puede generar consumo facturable. El modo de estudio, catálogo y progreso local no necesitan llamar al tutor.

## Bootstrap y acceso

La primera cuenta administradora se crea una sola vez. Ejemplo de forma, sustituyendo los marcadores desde un terminal seguro:

```sh
curl -sS -X POST https://academy.muelleaudiovisuales.com/api/admin/bootstrap \
  -H "Origin: https://academy.muelleaudiovisuales.com" \
  -H "Content-Type: application/json" \
  -d '{"setupKey":"<ADMIN_SETUP_KEY>","email":"<ADMIN_EMAIL>","password":"<PASSWORD_DE_14_O_MAS_CARACTERES>"}'
```

Después de existir un administrador, el endpoint de bootstrap rechaza nuevas altas. El administrador puede crear perfiles de profesor y técnico evaluador mediante el endpoint protegido correspondiente. El registro público, cuando está habilitado, crea solo perfil de alumno y exige `STUDENT_INVITE_CODE`.

La web mantiene el token de sesión en `sessionStorage` (ámbito de pestaña), no en `localStorage`. El Worker almacena únicamente el hash del token de sesión. El progreso de cursos se sincroniza por cuenta a través de `/api/progress`.

## Publicación del Worker

El Worker incluye un import local de `cloudflare/progress-schema.mjs`; Wrangler lo empaqueta durante el despliegue.

1. Comprueba que D1 está migrada y que los secretos anteriores están configurados.
2. Ejecuta **Deploy SHOW OS Academy Worker** desde la rama aprobada.
3. Comprueba el resultado de Wrangler y consulta:
   - `GET /api/health`
   - `GET /api/agent/health`
4. Realiza una prueba de login con una cuenta de prueba, carga `/api/me`, marca una lección y confirma que `/api/progress` guarda y devuelve el progreso.
5. Comprueba logout, expiración y rechazo de sesiones revocadas.

No se considera aceptado el despliegue solo porque el endpoint de salud responda.

## Publicación de los activos estáticos en IONOS

El workflow **Publicar SHOW OS CAMPUS en IONOS** publica el conjunto completo:

- `index.html`
- `app.js`
- `campus-data.js`
- `styles.css`

El script verifica la huella SSH oficial de IONOS, guarda una copia local de cada archivo existente, sube a nombres temporales, instala el conjunto y compara SHA-256. Si falla una transferencia o verificación, intenta restaurar todos los archivos previos.

Requisitos GitHub Actions:

- Secrets `IONOS_SFTP_USER` y `IONOS_SFTP_PASSWORD`, o la clave privada SFTP y su passphrase.
- `IONOS_REMOTE_DIR` solo si la raíz SFTP visible no es la carpeta del campus.
- El job de publicación está limitado a `main`; no se publica desde esta rama de desarrollo.

Tras la publicación, comprueba los cuatro archivos, la carga en móvil/escritorio y el login desde una cuenta de prueba.

## Pruebas de aceptación

- Se muestran los siete cursos, 34 unidades y 102 clases guiadas.
- Cada guía presenta objetivo, explicación, pasos, errores, pregunta, respuesta, práctica, evidencia, criterio de aceptación y fuente.
- El buscador, la apertura de unidades y las casillas de progreso funcionan.
- Un alumno puede iniciar sesión, marcar lecciones y sincronizar el expediente entre sesiones.
- Los perfiles y endpoints protegidos rechazan permisos no autorizados.
- El Worker devuelve errores controlados cuando faltan D1, secretos o sesión.
- El tutor IA devuelve rúbrica estructurada cuando la clave y el modelo están habilitados.
- La vista de diploma permanece identificada como vista previa hasta que exista evaluación revisada y emisión/verificación real.

## Límites que siguen abiertos

- No hay OAuth de Google/LinkedIn conectado.
- La sincronización de progreso no equivale a evaluación docente.
- No existe todavía flujo completo de entrega de evidencias, revisión por instructor, evaluación final persistente ni emisión/verificación de certificados.
- Las 102 guías son material didáctico escrito; no sustituyen vídeos, docente, laboratorio real, prácticas supervisadas ni revisión técnica final.
- La acreditación SHOW OS sería privada, no oficial ni equivalente a una certificación de fabricante.
- El tutor usa OpenAI; el resto del catálogo y progreso no necesita ese servicio.
- Esta rama sigue siendo desarrollo. No se ha desplegado aquí a IONOS ni a Cloudflare ni se ha aplicado la migración D1.

## Seguridad de publicación

No publiques secretos en el repositorio. Usa cuentas de prueba y datos no sensibles. Antes de aplicar migraciones o desplegar el Worker, conserva respaldo de D1 y configura rollback. No habilites acciones de control físico ni escritura de negocio hasta completar permisos, aprobación humana, auditoría y pruebas end-to-end.
