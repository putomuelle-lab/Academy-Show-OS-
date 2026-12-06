(() => {
  const $ = id => document.getElementById(id);
  const urlInput = $("tinyfishUrl"), codeInput = $("tinyfishCode"), output = $("tinyfishOutput"), status = $("tinyfishStatus");
  if (!urlInput || !codeInput || !output) return;
  const storedUrl = sessionStorage.getItem("showos_tinyfish_url") || "";
  urlInput.value = storedUrl;
  const save = () => {
    const endpoint = urlInput.value.trim().replace(/\/$/, "");
    const code = codeInput.value.trim();
    if (!/^https:\/\//i.test(endpoint) || !code) throw new Error("Indica la URL HTTPS del Worker y el código beta.");
    sessionStorage.setItem("showos_tinyfish_url", endpoint);
    sessionStorage.setItem("showos_tinyfish_code", code);
    return endpoint;
  };
  const request = async (path, body) => {
    const endpoint = save();
    const code = sessionStorage.getItem("showos_tinyfish_code");
    const response = await fetch(endpoint + path, { method: body ? "POST" : "GET", headers: { "X-SHOWOS-BETA-CODE": code, ...(body ? {"Content-Type":"application/json"} : {}) }, ...(body ? {body:JSON.stringify(body)} : {}) });
    if (!response.ok) { const data = await response.json().catch(()=>({})); throw new Error(data.error || "Error " + response.status); }
    if (path.endsWith("/automation")) return response.text();
    return response.json();
  };
  $("tinyfishSave")?.addEventListener("click", () => { try { save(); status.textContent = "Conexión guardada solo durante esta sesión."; } catch(e) { status.textContent = e.message; } });
  $("tinyfishHealth")?.addEventListener("click", async () => { try { const data = await request("/health"); status.textContent = data.status === "online" ? "TinyFish conectado." : "Respuesta recibida."; } catch(e) { status.textContent = e.message; } });
  $("tinyfishSearch")?.addEventListener("click", async () => { output.textContent = "Buscando…"; try { const data = await request("/search",{query:$("tinyfishQuery").value}); output.textContent = JSON.stringify(data,null,2); } catch(e) { output.textContent = e.message; } });
  $("tinyfishRead")?.addEventListener("click", async () => { output.textContent = "Leyendo página…"; try { const data = await request("/fetch",{urls:[$("tinyfishFetch").value]}); output.textContent = JSON.stringify(data,null,2); } catch(e) { output.textContent = e.message; } });
  $("tinyfishRun")?.addEventListener("click", async () => { output.textContent = "Ejecutando agente web…"; try { const data = await request("/automation",{url:$("tinyfishTaskUrl").value,goal:$("tinyfishGoal").value}); output.textContent = data; } catch(e) { output.textContent = e.message; } });
})();
