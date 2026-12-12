(() => {
  const $ = id => document.getElementById(id);
  const urlInput=$("tinyfishUrl"),codeInput=$("tinyfishCode"),output=$("tinyfishOutput"),status=$("tinyfishStatus");
  if(!urlInput||!codeInput||!output)return;
  urlInput.value=sessionStorage.getItem("showos_agent_url")||"https://show-os-tinyfish-gateway.putomuelle.workers.dev/api/agent";
  codeInput.value=sessionStorage.getItem("showos_agent_code")||sessionStorage.getItem("showos_tinyfish_code")||"";
  const save=()=>{
    const endpoint=urlInput.value.trim().replace(/\/$/,"");
    const code=codeInput.value.trim();
    if(!/^https:\/\//i.test(endpoint)||!code)throw new Error("Indica la URL HTTPS del Worker terminada en /api/agent y tu código beta.");
    sessionStorage.setItem("showos_agent_url",endpoint);
    sessionStorage.setItem("showos_agent_code",code);
    return endpoint;
  };
  const request=async(path,body)=>{
    const endpoint=save(),code=sessionStorage.getItem("showos_agent_code");
    const response=await fetch(endpoint+path,{method:body?"POST":"GET",headers:{"X-SHOWOS-ACCESS-CODE":code,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
    const data=await response.json().catch(()=>({error:"Respuesta no válida del agente."}));
    if(!response.ok)throw new Error(data.error||"Error "+response.status);
    return data;
  };
  const show=data=>{output.textContent=JSON.stringify(data,null,2);};
  $("tinyfishSave")?.addEventListener("click",()=>{try{save();status.textContent="Conexión SHOW OS guardada en esta sesión.";}catch(e){status.textContent=e.message;}});
  $("tinyfishHealth")?.addEventListener("click",async()=>{try{const d=await request("/health");status.textContent=d.status==="online"?"SHOW OS Agent conectado · "+d.provider:"Respuesta recibida.";}catch(e){status.textContent=e.message;}});
  $("tinyfishSearch")?.addEventListener("click",async()=>{output.textContent="Buscando con SHOW OS Agent…";try{show(await request("/search",{query:$("tinyfishQuery").value}));}catch(e){output.textContent=e.message;}});
  $("tinyfishRead")?.addEventListener("click",async()=>{output.textContent="Leyendo página…";try{show(await request("/read",{url:$("tinyfishFetch").value}));}catch(e){output.textContent=e.message;}});
  $("tinyfishRun")?.addEventListener("click",async()=>{output.textContent="Investigando y analizando con SHOW OS Agent…";try{show(await request("/run",{url:$("tinyfishTaskUrl").value,goal:$("tinyfishGoal").value}));}catch(e){output.textContent=e.message;}});

  $("tinyfishBrowserRun")?.addEventListener("click",async()=>{
    output.textContent="SHOW OS Agent está navegando por documentación pública y recopilando evidencias…";
    try{const data=await request("/browser",{url:$("tinyfishBrowserUrl").value,goal:$("tinyfishBrowserGoal").value});show(data);status.textContent="Misión completada · "+(data.taskId||"resultado recibido");}
    catch(e){output.textContent=e.message;status.textContent="La misión no pudo completarse.";}
  });
  $("tinyfishHistory")?.addEventListener("click",async()=>{
    output.textContent="Cargando historial persistente…";
    try{const data=await request("/tasks");show(data);status.textContent="Historial actualizado.";}
    catch(e){output.textContent=e.message;}
  });

})();