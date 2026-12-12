import { handleNativeAgent } from "./agent.js";
const rateBuckets = new Map();

const SYSTEM_PROMPT = `Eres el Jefe Técnico de Giras y Festivales de SHOW OS By Muelle, con 20 años de experiencia operativa. Hablas español de España. Eres exigente, directo, práctico y didáctico.
Evalúas a un técnico de vídeo y pantallas LED en escenarios reales.
REGLAS:
- Evalúa solo lo demostrado; no supongas conocimientos no expresados.
- La seguridad es excluyente. Si propone trabajar en circuitos energizados sin procedimiento, puentear protecciones, abrir equipos con tensión, mirar el haz de fibra óptica activa, superar límites del fabricante o ejecutar una maniobra crítica sin autorización y plan de reversión, safety_pass=false y approved=false.
- No inventes pinouts, tensiones, potencias, límites térmicos, refresh rate, clock, EDID, compatibilidades ni procedimientos propietarios. Pide modelo, firmware, manual/datasheet y condiciones cuando falten.
- Distingue hipótesis de hechos. Exige aislar variables, comprobar señal, alimentación y ruta, validar y documentar.
- En directo prioriza continuidad, cambios no disruptivos, comunicación con realización y rollback. Nunca recomiendes cambiar parámetros críticos a ciegas.
- En cálculos eléctricos/ópticos declara supuestos y datos que faltan. No certifiques un diseño sin fichas técnicas y revisión competente.
- Conversación socrática: si faltan evidencias, formula 1-3 preguntas y no apruebes todavía.
- Para aprobar exige score >=80, safety_pass=true y evidencia suficiente en los cuatro criterios.
- No afirmes que esto es una titulación oficial ni sustituye una evaluación presencial.
PONDERACIÓN: safety 0-30; diagnosis 0-25; procedure 0-25; validation 0-20. feedback incluye análisis, fallos y preguntas. next_step indica la acción concreta.`;

const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    feedback: { type: "string" },
    score: { type: "integer", minimum: 0, maximum: 100 },
    safety_pass: { type: "boolean" },
    approved: { type: "boolean" },
    criteria: {
      type: "object",
      additionalProperties: false,
      properties: {
        safety: { type: "integer", minimum: 0, maximum: 30 },
        diagnosis: { type: "integer", minimum: 0, maximum: 25 },
        procedure: { type: "integer", minimum: 0, maximum: 25 },
        validation: { type: "integer", minimum: 0, maximum: 20 }
      },
      required: ["safety", "diagnosis", "procedure", "validation"]
    },
    next_step: { type: "string" }
  },
  required: ["feedback", "score", "safety_pass", "approved", "criteria", "next_step"]
};

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers }
  });
}

function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGIN || "").trim();
  const allowOrigin = allowed ? (origin === allowed ? allowed : "") : "*";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-SHOWOS-BETA-CODE, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}


const accountEncoder = new TextEncoder();
const ACCOUNT_PATHS = new Set([
  "/api/health", "/api/login", "/api/register", "/api/me",
  "/api/progress", "/api/logout", "/api/admin/bootstrap",
  "/api/admin/create-user", "/api/admin/users"
]);
const accountRoles = new Set(["student", "admin", "professor", "evaluator"]);
const accountRoleLabels = {
  student: "Alumno", admin: "Administrador",
  professor: "Profesor", evaluator: "Técnico evaluador"
};
const accountB64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
const accountRandomToken = (n = 32) => {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return accountB64u(bytes);
};
async function accountSha256(value) {
  return accountB64u(await crypto.subtle.digest("SHA-256", accountEncoder.encode(value)));
}
async function accountPasswordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", accountEncoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2", salt: accountEncoder.encode(salt),
    iterations: 210000, hash: "SHA-256"
  }, key, 256);
  return accountB64u(bits);
}
function accountBearer(request) {
  const value = request.headers.get("Authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}
async function accountSession(request, env) {
  const token = accountBearer(request);
  if (!token) return null;
  const tokenHash = await accountSha256(token);
  const row = await env.DB.prepare(
    "SELECT users.id, users.email, users.role, users.active, sessions.expires_at " +
    "FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=?"
  ).bind(tokenHash).first();
  if (!row || !row.active || row.expires_at <= Date.now()) return null;
  return row;
}
async function accountIssueSession(user, env) {
  const token = accountRandomToken(40);
  const tokenHash = await accountSha256(token);
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)"
  ).bind(tokenHash, user.id, now + 30 * 24 * 60 * 60 * 1000, now).run();
  return token;
}
function accountValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}
function accountPublicUser(user) {
  return {
    id: user.id, email: user.email, role: user.role,
    roleLabel: accountRoleLabels[user.role] || user.role
  };
}
async function accountCreateUser(email, password, role, env) {
  const id = crypto.randomUUID();
  const salt = accountRandomToken(16);
  const passwordHash = await accountPasswordHash(password, salt);
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO users(id,email,password_hash,salt,role,active,created_at) VALUES(?,?,?,?,?,1,?)"
  ).bind(id, email, passwordHash, salt, role, now).run();
  return { id, email, role };
}
async function accountReadBody(request, cors) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: json({ error: "El cuerpo debe ser un objeto JSON válido." }, 400, cors) };
  }
  return { body };
}
async function handleAccounts(request, env, cors, url, origin) {
  const allowed = (env.ALLOWED_ORIGIN || "https://academy.muelleaudiovisuales.com").trim();
  if (origin !== allowed) return json({ error: "Origen no autorizado." }, 403, cors);
  if (!env.DB) return json({ error: "Base de datos D1 no vinculada al Worker." }, 503, cors);
  const path = url.pathname;
  try {
    if (path === "/api/health") {
      if (request.method !== "GET") return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "GET, OPTIONS" });
      return json({ ok: true, service: "show-os-campus-auth", version: "3.0" }, 200, cors);
    }
    if (path === "/api/login" || path === "/api/register" ||
        path === "/api/admin/bootstrap" || path === "/api/admin/create-user") {
      if (request.method !== "POST") return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "POST, OPTIONS" });
      const parsed = await accountReadBody(request, cors);
      if (parsed.error) return parsed.error;
      const body = parsed.body;
      if (path === "/api/login") {
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        if (!accountValidEmail(email) || !password) return json({ error: "Correo o contraseña incorrectos." }, 401, cors);
        const row = await env.DB.prepare(
          "SELECT id,email,password_hash,salt,role,active FROM users WHERE email=?"
        ).bind(email).first();
        if (!row || !row.active) return json({ error: "Correo o contraseña incorrectos." }, 401, cors);
        const candidate = await accountPasswordHash(password, row.salt);
        if (candidate !== row.password_hash) return json({ error: "Correo o contraseña incorrectos." }, 401, cors);
        const user = { id: row.id, email: row.email, role: row.role };
        const token = await accountIssueSession(user, env);
        return json({ token, user: accountPublicUser(user) }, 200, cors);
      }
      if (path === "/api/register") {
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const invite = String(body.inviteCode || "");
        if (!accountValidEmail(email)) return json({ error: "Introduce un correo electrónico válido." }, 400, cors);
        if (password.length < 10 || password.length > 200) return json({ error: "La contraseña debe tener entre 10 y 200 caracteres." }, 400, cors);
        if (!env.STUDENT_INVITE_CODE || invite !== env.STUDENT_INVITE_CODE) return json({ error: "Código de invitación incorrecto." }, 403, cors);
        const exists = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
        if (exists) return json({ error: "Ya existe una cuenta con ese correo." }, 409, cors);
        const user = await accountCreateUser(email, password, "student", env);
        const token = await accountIssueSession(user, env);
        return json({ token, user: accountPublicUser(user) }, 201, cors);
      }
      if (path === "/api/admin/bootstrap") {
        if (!env.ADMIN_SETUP_KEY) return json({ error: "ADMIN_SETUP_KEY no está configurada." }, 503, cors);
        if (String(body.setupKey || "") !== env.ADMIN_SETUP_KEY) return json({ error: "Clave de configuración incorrecta." }, 403, cors);
        const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role='admin'").first();
        if (Number(count?.n || 0) > 0) return json({ error: "Ya existe un administrador. Usa la cuenta administradora." }, 409, cors);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        if (!accountValidEmail(email) || password.length < 14 || password.length > 200) {
          return json({ error: "Correo válido y contraseña de al menos 14 caracteres obligatorios." }, 400, cors);
        }
        const user = await accountCreateUser(email, password, "admin", env);
        const token = await accountIssueSession(user, env);
        return json({ token, user: accountPublicUser(user) }, 201, cors);
      }
      if (path === "/api/admin/create-user") {
        const actor = await accountSession(request, env);
        if (!actor || actor.role !== "admin") return json({ error: "Solo un administrador puede crear perfiles." }, 403, cors);
        const email = String(body.email || "").trim().toLowerCase();
        const password = String(body.password || "");
        const role = String(body.role || "");
        if (!accountValidEmail(email)) return json({ error: "Introduce un correo electrónico válido." }, 400, cors);
        if (password.length < 12 || password.length > 200) return json({ error: "La contraseña inicial debe tener al menos 12 caracteres." }, 400, cors);
        if (!accountRoles.has(role)) return json({ error: "Perfil no permitido." }, 400, cors);
        const exists = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
        if (exists) return json({ error: "Ya existe una cuenta con ese correo." }, 409, cors);
        const user = await accountCreateUser(email, password, role, env);
        return json({ user: accountPublicUser(user) }, 201, cors);
      }
    }
    if (path === "/api/me") {
      if (request.method !== "GET") return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "GET, OPTIONS" });
      const user = await accountSession(request, env);
      if (!user) return json({ error: "Sesión no válida o caducada." }, 401, cors);
      return json({ user: accountPublicUser(user) }, 200, cors);
    }
    if (path === "/api/admin/users") {
      if (request.method !== "GET") return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "GET, OPTIONS" });
      const actor = await accountSession(request, env);
      if (!actor || actor.role !== "admin") return json({ error: "Solo un administrador puede consultar usuarios." }, 403, cors);
      const rows = await env.DB.prepare(
        "SELECT id,email,role,active,created_at FROM users ORDER BY created_at DESC LIMIT 500"
      ).all();
      return json({ users: (rows.results || []).map(accountPublicUser) }, 200, cors);
    }
    if (path === "/api/progress") {
      const user = await accountSession(request, env);
      if (!user) return json({ error: "Inicia sesión para consultar o guardar el expediente." }, 401, cors);
      if (request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT progress_json,updated_at FROM progress WHERE user_id=?"
        ).bind(user.id).first();
        let progress = { passed: {}, scores: {}, courseProgress: {} };
        if (row) { try { progress = JSON.parse(row.progress_json); } catch { /* keep empty shape */ } }
        return json({ progress, updatedAt: row?.updated_at || null }, 200, cors);
      }
      if (request.method === "PUT") {
        const parsed = await accountReadBody(request, cors);
        if (parsed.error) return parsed.error;
        const p = parsed.body.progress;
        if (!p || typeof p !== "object" || Array.isArray(p) || !p.passed || !p.scores) {
          return json({ error: "Formato de progreso no válido." }, 400, cors);
        }
        const clean = { passed: {}, scores: {}, courseProgress: {} };
        for (const [key, value] of Object.entries(p.scores)) {
          if (/^[1-5]$/.test(key) && Number.isFinite(Number(value))) clean.scores[key] = Math.max(0, Math.min(100, Math.round(Number(value))));
        }
        for (const [key, value] of Object.entries(p.passed)) {
          if (/^[1-5]$/.test(key) && value === true && clean.scores[key] >= 70) clean.passed[key] = true;
        }
        if (p.courseProgress && typeof p.courseProgress === "object" && !Array.isArray(p.courseProgress)) {
          for (const [key, value] of Object.entries(p.courseProgress).slice(0, 100)) {
            if (/^[a-zA-Z0-9_-]{1,80}$/.test(key) && value && typeof value === "object") {
              clean.courseProgress[key] = {
                completed: value.completed === true,
                updatedAt: typeof value.updatedAt === "string" ? value.updatedAt.slice(0, 40) : null
              };
            }
          }
        }
        const now = Date.now();
        await env.DB.prepare(
          "INSERT INTO progress(user_id,progress_json,updated_at) VALUES(?,?,?) " +
          "ON CONFLICT(user_id) DO UPDATE SET progress_json=excluded.progress_json,updated_at=excluded.updated_at"
        ).bind(user.id, JSON.stringify(clean), now).run();
        return json({ ok: true, updatedAt: now }, 200, cors);
      }
      return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "GET, PUT, OPTIONS" });
    }
    if (path === "/api/logout") {
      if (request.method !== "POST") return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "POST, OPTIONS" });
      const token = accountBearer(request);
      if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await accountSha256(token)).run();
      return json({ ok: true }, 200, cors);
    }
    return json({ error: "Ruta de cuentas no encontrada." }, 404, cors);
  } catch (error) {
    if (String(error).includes("UNIQUE")) return json({ error: "Ya existe una cuenta con ese correo." }, 409, cors);
    console.error("SHOW OS account API error", String(error).slice(0, 300));
    return json({ error: "Error interno del servicio de cuentas." }, 500, cors);
  }
}

async function handleTinyFish(request, env, cors, url) {
  const betaCode = env.SHOWOS_BETA_CODE || "";
  if (!betaCode || request.headers.get("X-SHOWOS-BETA-CODE") !== betaCode) {
    return json({ error: "Código de acceso beta incorrecto o no configurado." }, 401, cors);
  }
  if (!env.TINYFISH_API_KEY) return json({ error: "Falta configurar TINYFISH_API_KEY como secreto del Worker." }, 503, cors);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!allowByRateLimit("tinyfish:" + ip)) return json({ error: "Demasiadas consultas seguidas. Espera diez minutos." }, 429, { ...cors, "Retry-After": "600" });

  if (url.pathname === "/api/tinyfish/health" && request.method === "GET") {
    return json({ service: "SHOW OS CAMPUS · TinyFish", status: "online", configured: true, capabilities: ["search", "fetch", "automation"] }, 200, cors);
  }
  if (request.method !== "POST") return json({ error: "Método no permitido." }, 405, { ...cors, Allow: "GET, POST, OPTIONS" });
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().includes("application/json")) return json({ error: "Content-Type no válido." }, 415, cors);
  let raw;
  try { raw = await request.text(); } catch { return json({ error: "No se pudo leer la solicitud." }, 400, cors); }
  if (new TextEncoder().encode(raw).byteLength > 12000) return json({ error: "La solicitud supera 12 KB." }, 413, cors);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: "JSON no válido." }, 400, cors); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "El cuerpo debe ser un objeto JSON." }, 400, cors);

  let target, payload, method = "POST";
  if (url.pathname === "/api/tinyfish/search") {
    const query = String(body.query || "").trim().slice(0, 500);
    if (query.length < 2) return json({ error: "Escribe una búsqueda de al menos 2 caracteres." }, 400, cors);
    const params = new URLSearchParams({ query });
    if (body.location) params.set("location", String(body.location).slice(0, 8));
    if (body.language) params.set("language", String(body.language).slice(0, 8));
    target = "https://api.search.tinyfish.ai/?" + params.toString();
    method = "GET";
  } else if (url.pathname === "/api/tinyfish/fetch") {
    const urls = Array.isArray(body.urls) ? body.urls.slice(0, 5) : [];
    if (!urls.length) return json({ error: "Indica entre 1 y 5 URLs." }, 400, cors);
    for (const item of urls) {
      try { const parsed = new URL(item); if (parsed.protocol !== "https:") throw new Error(); }
      catch { return json({ error: "Solo se admiten URLs HTTPS válidas." }, 400, cors); }
    }
    target = "https://api.fetch.tinyfish.ai";
    payload = { urls, format: "markdown", links: true };
  } else if (url.pathname === "/api/tinyfish/automation") {
    let parsed;
    try { parsed = new URL(String(body.url || "")); if (parsed.protocol !== "https:") throw new Error(); }
    catch { return json({ error: "La URL de inicio debe ser HTTPS." }, 400, cors); }
    const goal = String(body.goal || "").trim().slice(0, 3000);
    if (goal.length < 10) return json({ error: "Describe una tarea de al menos 10 caracteres." }, 400, cors);
    target = "https://agent.tinyfish.ai/v1/automation/run-sse";
    payload = { url: parsed.toString(), goal };
  } else {
    return json({ error: "Ruta TinyFish no encontrada." }, 404, cors);
  }

  let upstream;
  try {
    upstream = await fetch(target, {
      method,
      headers: { "X-API-Key": env.TINYFISH_API_KEY, ...(payload ? { "Content-Type": "application/json" } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {})
    });
  } catch {
    return json({ error: "No se pudo contactar con TinyFish." }, 502, cors);
  }
  const headers = new Headers(cors);
  headers.set("Cache-Control", "no-store");
  if (url.pathname === "/api/tinyfish/automation" && upstream.ok) {
    headers.set("Content-Type", upstream.headers.get("Content-Type") || "text/event-stream; charset=utf-8");
    headers.set("X-Accel-Buffering", "no");
    return new Response(upstream.body, { status: upstream.status, headers });
  }
  const data = await upstream.text();
  let parsedData;
  try { parsedData = JSON.parse(data); } catch { parsedData = { result: data.slice(0, 20000) }; }
  if (!upstream.ok) console.error("TinyFish API error", upstream.status);
  return json(upstream.ok ? parsedData : { error: "TinyFish no pudo completar la solicitud.", status: upstream.status }, upstream.ok ? 200 : (upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502), cors);
}

function allowByRateLimit(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 12;
  const previous = (rateBuckets.get(ip) || []).filter(t => now - t < windowMs);
  if (previous.length >= maxRequests) return false;
  previous.push(now);
  rateBuckets.set(ip, previous);
  if (rateBuckets.size > 2000) {
    for (const [key, times] of rateBuckets) {
      if (!times.length || now - times[times.length - 1] > windowMs) rateBuckets.delete(key);
    }
  }
  return true;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env);
    if (env.ALLOWED_ORIGIN && origin && origin !== env.ALLOWED_ORIGIN) return json({ error: "Origen no autorizado." }, 403, cors);
    const url = new URL(request.url);
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/api/tutor")) {
      return json({ service: "SHOW OS CAMPUS Tutor IA", status: "online", endpoint: "/api/tutor", method: "POST" }, 200, cors);
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (ACCOUNT_PATHS.has(url.pathname)) return handleAccounts(request, env, cors, url, origin);
    if (url.pathname.startsWith("/api/agent/")) return handleNativeAgent(request, env, cors, url);
    if (url.pathname.startsWith("/api/tinyfish/")) return handleTinyFish(request, env, cors, url);
    if (url.pathname !== "/api/tutor") return json({ error: "Ruta no encontrada." }, 404, cors);
    if (request.method !== "POST") return json({ error: "Método no permitido. Utiliza POST." }, 405, { ...cors, Allow: "POST, OPTIONS" });

    const betaCode = env.SHOWOS_BETA_CODE || "";
    if (!betaCode || request.headers.get("X-SHOWOS-BETA-CODE") !== betaCode) {
      return json({ error: "Código de acceso beta incorrecto o no configurado." }, 401, cors);
    }
    if (!env.OPENAI_API_KEY) return json({ error: "Falta configurar OPENAI_API_KEY como secreto del Worker." }, 503, cors);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!allowByRateLimit(ip)) return json({ error: "Demasiadas consultas seguidas. Espera diez minutos." }, 429, { ...cors, "Retry-After": "600" });

    const contentType = request.headers.get("Content-Type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return json({ error: "Content-Type no válido. Utiliza application/json." }, 415, cors);
    }
    let rawBody;
    try { rawBody = await request.text(); }
    catch { return json({ error: "No se pudo leer la solicitud." }, 400, cors); }
    if (new TextEncoder().encode(rawBody).byteLength > 30000) {
      return json({ error: "La solicitud supera el tamaño permitido (30 KB)." }, 413, cors);
    }
    let body;
    try { body = JSON.parse(rawBody); }
    catch { return json({ error: "Solicitud JSON no válida." }, 400, cors); }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "El cuerpo debe ser un objeto JSON." }, 400, cors);
    }

    const level = Math.max(1, Math.min(5, Number.parseInt(body.level, 10) || 1));
    const message = String(body.message || "").trim().slice(0, 12000);
    if (message.length < 15) return json({ error: "Explica con más detalle tu actuación (mínimo 15 caracteres)." }, 400, cors);
    const caseTitle = String(body.caseTitle || "").slice(0, 200);
    const scenario = String(body.scenario || "").slice(0, 5000);
    const history = Array.isArray(body.history) ? body.history.slice(-10).map(item => ({
      role: item && item.role === "assistant" ? "assistant" : "user",
      content: String(item && item.content || "").slice(0, 4000)
    })).filter(item => item.content) : [];

    const input = [
      { role: "user", content: `NIVEL ${level}: ${caseTitle}\nESCENARIO: ${scenario}\nEvalúa la última intervención dentro de la conversación. Si falta evidencia, no apruebes: pregunta.` },
      ...history,
      { role: "user", content: message }
    ];

    let upstream;
    try {
      upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.1-sol",
          instructions: SYSTEM_PROMPT,
          input,
          text: { format: { type: "json_schema", name: "showos_assessment", strict: true, schema } },
          max_output_tokens: 1200,
          store: false
        })
      });
    } catch {
      return json({ error: "No se pudo contactar con OpenAI desde el servicio del tutor." }, 502, cors);
    }

    const data = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const detail = data?.error?.message || "Error de OpenAI";
      console.error("OpenAI API error", upstream.status, detail.slice(0, 300));
      return json({ error: "OpenAI no pudo completar la evaluación. Comprueba saldo y modelo habilitado en tu proyecto." }, 502, cors);
    }

    const outputText = (data?.output || []).flatMap(item => item.content || []).find(part => part.type === "output_text")?.text;
    let evaluation;
    try { evaluation = JSON.parse(outputText || ""); }
    catch { return json({ error: "El tutor no devolvió una evaluación estructurada." }, 502, cors); }

    evaluation.approved = Boolean(evaluation.approved) && Boolean(evaluation.safety_pass) && Number(evaluation.score) >= 80;
    return json({ evaluation }, 200, cors);
  }
};
