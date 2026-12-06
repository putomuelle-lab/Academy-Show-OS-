"use strict";

const Client = require("ssh2-sftp-client");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const posix = path.posix;

const HOST = "access-5021514183.webspace-host.com";
const PORT = 22;
const FILES = ["index.html", "app.js", "styles.css"];

const IONOS_HOST_KEY_FINGERPRINTS = new Set([
  "J4oM+B2g7zZWAI3DolXR1e4vdIMrGO301kEN14/slsQ",
  "psLDE8kfhoS9GWrc/GTrdlPvyKPcWcGZv2JxOCvwF3w",
  "1gx2w8Rtv3wCgi7Jh8myf/KVd72cRQbow03UP8P095Q",
]);

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error("Falta configurar el secreto de GitHub: " + name);
  }
  return value;
}

function remoteDirectory() {
  const raw = (process.env.IONOS_REMOTE_DIR || "/show-os-campus").trim();
  if (!raw || raw.includes("..") || raw.includes("\0")) {
    throw new Error("IONOS_REMOTE_DIR no es una ruta válida.");
  }
  if (raw === "/") return "/";
  return "/" + raw.replace(/^\/+|\/+$/g, "");
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function main() {
  const username = required("IONOS_SFTP_USER");
  const password = required("IONOS_SFTP_PASSWORD");
  const remoteDir = remoteDirectory();

  for (const file of FILES) {
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      throw new Error("Falta un archivo necesario: " + file);
    }
  }

  const runId = String(process.env.GITHUB_RUN_ID || Date.now())
    .replace(/[^a-zA-Z0-9_-]/g, "");

  const localBackupDir = "deploy-backup";
  fs.mkdirSync(localBackupDir, { recursive: true });

  const entries = FILES.map((file) => ({
    file,
    source: fs.readFileSync(file),
    target: posix.join(remoteDir, file),
    temp: posix.join(remoteDir, "." + file + ".showos-upload-" + runId),
    rollback: posix.join(remoteDir, "." + file + ".showos-rollback-" + runId),
    existed: false,
    oldMoved: false,
    installed: false,
  }));

  const sftp = new Client("SHOW OS IONOS deployment");
  let connected = false;

  try {
    await sftp.connect({
      host: HOST,
      port: PORT,
      username,
      password,
      readyTimeout: 20000,
      keepaliveInterval: 10000,
      hostHash: "sha256",
      hostVerifier: (hostKey) => {
        if (typeof hostKey !== "string" || !/^[0-9a-f]{64}$/i.test(hostKey)) {
          return false;
        }
        const fingerprint = Buffer.from(hostKey, "hex").toString("base64");
        console.log("Huella SSH recibida de IONOS: SHA256:" + fingerprint);
        return [...IONOS_HOST_KEY_FINGERPRINTS].some(allowed => allowed.replace(/=+$/, '') === fingerprint.replace(/=+$/, ''));
      },
    });
    connected = true;

    const dirInfo = await sftp.exists(remoteDir);
    if (dirInfo !== "d") {
      throw new Error("No existe la carpeta remota o la cuenta no tiene acceso.");
    }

    // Primero se respaldan los archivos existentes y se suben todos los temporales.
    for (const entry of entries) {
      const existing = await sftp.exists(entry.target);
      entry.existed = Boolean(existing);

      if (entry.existed) {
        const oldContents = await sftp.get(entry.target);
        const oldBuffer = Buffer.isBuffer(oldContents)
          ? oldContents
          : Buffer.from(oldContents);
        fs.writeFileSync(path.join(localBackupDir, entry.file), oldBuffer);
      }

      await sftp.put(entry.source, entry.temp);
    }

    fs.appendFileSync(
      required("GITHUB_OUTPUT"),
      "had_existing=" + entries.some((entry) => entry.existed) + "\n"
    );

    // Se apartan los originales antes de instalar los nuevos.
    for (const entry of entries) {
      if (entry.existed) {
        await sftp.rename(entry.target, entry.rollback);
        entry.oldMoved = true;
      }
    }

    // Instalación y verificación de los tres archivos.
    for (const entry of entries) {
      await sftp.rename(entry.temp, entry.target);
      entry.installed = true;

      const deployed = await sftp.get(entry.target);
      const deployedBuffer = Buffer.isBuffer(deployed)
        ? deployed
        : Buffer.from(deployed);

      if (sha256(entry.source) !== sha256(deployedBuffer)) {
        throw new Error("La verificación SHA-256 ha fallado: " + entry.file);
      }
    }

    // Solo se eliminan las copias remotas tras verificar todos los archivos.
    console.log("Publicación verificada: " + FILES.join(", "));

    // La publicación ya está verificada. Un fallo limpiando copias
    // antiguas no debe iniciar una reversión después de borrar respaldos.
    for (const entry of entries) {
      if (entry.oldMoved) {
        try {
          await sftp.delete(entry.rollback);
          entry.oldMoved = false;
        } catch {
          console.warn("Copia remota conservada para revisión: " + entry.rollback);
        }
      }
    }
    for (const entry of entries) {
      console.log(entry.file + " SHA-256: " + sha256(entry.source));
    }
  } catch (error) {
    console.error("Fallo en publicación; intentando revertir los cambios.");

    for (const entry of [...entries].reverse()) {
      try {
        if (entry.installed && await sftp.exists(entry.target)) {
          await sftp.delete(entry.target);
        }
        if (entry.oldMoved && await sftp.exists(entry.rollback)) {
          await sftp.rename(entry.rollback, entry.target);
          entry.oldMoved = false;
        }
        if (await sftp.exists(entry.temp)) {
          await sftp.delete(entry.temp);
        }
      } catch (rollbackError) {
        console.error("No se pudo completar la reversión de " + entry.file);
      }
    }
    throw error;
  } finally {
    if (connected) await sftp.end().catch(() => {});
  }
}

main().catch((error) => {
  console.error("No se pudo publicar SHOW OS CAMPUS por SFTP.");
  console.error(error && error.message ? error.message : "Error desconocido.");
  process.exitCode = 1;
});
