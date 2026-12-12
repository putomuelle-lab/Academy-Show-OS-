"use strict";

const Client = require("ssh2-sftp-client");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const posix = require("node:path").posix;

const HOST = "access-5021514183.webspace-host.com";
const PORT = 22;

// Huellas SHA-256 oficiales publicadas por IONOS para sus servidores Web Hosting.
// Se calcula SHA-256 directamente sobre la clave pública SSH recibida.
const IONOS_HOST_KEY_FINGERPRINTS = new Set([
  "J4oM+B2g7zZWAI3DolXR1e4vdIMrGO301kEN14/slsQ", // ECDSA
  "psLDE8kfhoS9GWrc/GTrdlPvyKPcWcGZv2JxOCvwF3w", // RSA
  "1gx2w8Rtv3wCgi7Jh8myf/KVd72cRQbow03UP8P095Q", // ED25519
]);

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error("Falta configurar el secreto de GitHub: " + name);
  }
  return value;
}

function remoteDirectory() {
  const raw = (process.env.IONOS_REMOTE_DIR || "/").trim();
  if (!raw || raw.includes("..") || raw.includes("\0")) {
    throw new Error("IONOS_REMOTE_DIR no es una ruta válida.");
  }

  // IONOS asigna el usuario SFTP a /Show-OS-Campus. Esa carpeta pasa a ser
  // la raíz visible de la sesión (chroot/home), por lo que desde SFTP se usa
  // "/" y no la ruta física del hosting. También normalizamos el valor antiguo
  // de GitHub Actions para evitar que apunte a una carpeta inexistente.
  const normalized = "/" + raw.replace(/^\/+|\/+$/g, "");
  if (normalized.toLowerCase() === "/show-os-campus") return "/";
  return normalized === "/" ? "/" : normalized;
}

async function main() {
  const username = required("IONOS_SFTP_USER");
  const privateKey = process.env.IONOS_SFTP_PRIVATE_KEY;
  const password = process.env.IONOS_SFTP_PASSWORD;
  // Si ambos métodos están configurados, prioriza contraseña para evitar que
  // una clave privada antigua o con formato incompatible bloquee el despliegue.
  const usePassword = Boolean(password && password.trim());
  if (!usePassword && (!privateKey || !privateKey.trim())) {
    throw new Error("Configura IONOS_SFTP_PASSWORD o IONOS_SFTP_PRIVATE_KEY en GitHub Actions.");
  }
  const remoteDir = remoteDirectory();

  // Publica el conjunto completo de archivos que consume la academia.
  const files = ["index.html", "app.js", "campus-data.js", "styles.css", "tinyfish.js", "vj-pro.html", "show-os-agent-logo.svg"];
  for (const file of files) {
    if (!fs.existsSync(file)) throw new Error("No se encontró el archivo requerido: " + file);
  }

  const runId = String(process.env.GITHUB_RUN_ID || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "");
  const transfers = files.map(file => ({
    file,
    source: fs.readFileSync(file),
    remote: posix.join(remoteDir, file),
    temp: posix.join(remoteDir, "." + file + ".showos-upload-" + runId),
    rollback: posix.join(remoteDir, "." + file + ".showos-rollback-" + runId),
    existed: false,
    moved: false,
    installed: false,
  }));

  const sftp = new Client("SHOW OS IONOS deployment");
  let connected = false;

  try {
    await sftp.connect({
      host: HOST,
      port: PORT,
      username,
      ...(usePassword
        ? { password }
        : { privateKey: privateKey.replace(/\\n/g, "\n"), passphrase: process.env.IONOS_SFTP_PASSPHRASE || undefined }),
      readyTimeout: 20000,
      keepaliveInterval: 10000,
      // Fail closed: no se acepta ninguna clave de servidor que no esté
      // incluida en la lista oficial de huellas publicadas por IONOS.
      hostVerifier: (hostKey) => {
        if (!Buffer.isBuffer(hostKey)) return false;
        const fingerprint = crypto.createHash("sha256").update(hostKey).digest("base64");
        const normalizedFingerprint = fingerprint.replace(/=+$/, "");
        console.log("Huella SSH SHA256 recibida del servidor IONOS: " + fingerprint);
        return [...IONOS_HOST_KEY_FINGERPRINTS].some((value) => value.replace(/=+$/, "") === normalizedFingerprint);
      },
    });
    connected = true;

    const dirInfo = await sftp.exists(remoteDir);
    if (!dirInfo || dirInfo !== "d") {
      throw new Error("No existe la carpeta remota o la cuenta no tiene permiso para acceder a ella.");
    }

    for (const item of transfers) {
      const existing = await sftp.exists(item.remote);
      item.existed = Boolean(existing);
      if (item.existed) {
        const oldContents = await sftp.get(item.remote);
        const oldBuffer = Buffer.isBuffer(oldContents) ? oldContents : Buffer.from(oldContents);
        fs.mkdirSync("deploy-backup", { recursive: true });
        fs.writeFileSync(path.join("deploy-backup", item.file), oldBuffer);
      }
      await sftp.put(item.source, item.temp);
    }
    fs.appendFileSync(required("GITHUB_OUTPUT"), "had_existing=" + (transfers.some(x => x.existed) ? "true" : "false") + "\n");

    try {
      // Mueve los archivos actuales a rollback y después instala el conjunto nuevo.
      for (const item of transfers) {
        if (item.existed) {
          await sftp.rename(item.remote, item.rollback);
          item.moved = true;
        }
      }
      for (const item of transfers) {
        await sftp.rename(item.temp, item.remote);
        item.installed = true;
        const deployed = await sftp.get(item.remote);
        const deployedBuffer = Buffer.isBuffer(deployed) ? deployed : Buffer.from(deployed);
        const expectedHash = crypto.createHash("sha256").update(item.source).digest("hex");
        const actualHash = crypto.createHash("sha256").update(deployedBuffer).digest("hex");
        if (expectedHash !== actualHash) {
          throw new Error("La comprobación del archivo publicado no coincide: " + item.file);
        }
      }
      for (const item of transfers) {
        if (item.moved && await sftp.exists(item.rollback)) await sftp.delete(item.rollback);
      }
      console.log("Publicación verificada: " + files.join(", "));
    } catch (deploymentError) {
      // Revierte el conjunto completo si falla cualquier transferencia o verificación.
      for (const item of [...transfers].reverse()) {
        if (item.installed && await sftp.exists(item.remote)) await sftp.delete(item.remote);
        if (item.moved && await sftp.exists(item.rollback)) await sftp.rename(item.rollback, item.remote);
        if (await sftp.exists(item.temp)) await sftp.delete(item.temp);
      }
      throw deploymentError;
    }
  } finally {
    if (connected) {
      await sftp.end().catch(() => {});
    }
  }
}

main().catch((error) => {
  // No se imprimen variables de entorno ni credenciales.
  console.error("No se pudo publicar SHOW OS CAMPUS por SFTP.");
  console.error(error && error.message ? error.message : "Error desconocido.");
  if (error && error.stack) console.error(error.stack);
  process.exitCode = 1;
});
