import { ScenarioEngine } from './engine.mjs';
import { virtualEquipmentProfiles } from './profiles.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const main = document.querySelector('.main');
const nav = document.querySelector('.nav');
if (main && nav && !document.getElementById('equipmentLab')) {
  const navButton = document.createElement('button');
  navButton.type = 'button';
  navButton.dataset.page = 'equipmentLab';
  navButton.textContent = '⚙  Laboratorio de equipos';
  navButton.setAttribute('aria-label', 'Abrir laboratorio de equipos virtuales');
  const before = nav.querySelector('[data-page="webagent"]');
  before ? before.insertAdjacentElement('beforebegin', navButton) : nav.append(navButton);

  const page = document.createElement('section');
  page.id = 'equipmentLab';
  page.className = 'page hidden';
  page.innerHTML = `
    <div class="card">
      <div class="eyebrow">SHOW OS ACADEMY · LABORATORIO MULTIDISCIPLINA</div>
      <h2>Simulador universal de equipos</h2>
      <p class="muted">Practica operaciones de sonido, iluminación, vídeo, LED y redes en perfiles virtuales. Estos perfiles son sintéticos: no representan compatibilidad con fabricantes ni se conectan a equipos reales.</p>
      <div class="notice"><b>ENTORNO AISLADO · SOLO SIMULACIÓN</b><br>No hay conexión LAN, acceso a hardware ni ejecución de órdenes físicas. Las maniobras de potencia, rigging, seguridad y emergencia quedan fuera del control de este simulador.</div>
      <label for="equipmentProfile">Equipo virtual</label>
      <select id="equipmentProfile" class="field"></select>
      <div id="equipmentCapabilities"></div>
      <div id="equipmentResult" class="feedback" aria-live="polite"></div>
      <div class="actions"><button type="button" class="btn secondary" id="equipmentReset">Reiniciar laboratorio</button></div>
      <p class="muted">La actividad queda en memoria durante esta sesión de navegador. No es una evaluación acreditable ni se sincroniza con el expediente.</p>
    </div>`;
  main.append(page);

  const profileSelect = page.querySelector('#equipmentProfile');
  const capabilityHost = page.querySelector('#equipmentCapabilities');
  const resultHost = page.querySelector('#equipmentResult');
  let engine;
  let activeProfile;

  for (const profile of virtualEquipmentProfiles) {
    const option = document.createElement('option');
    option.value = profile.deviceId;
    option.textContent = `${profile.domain.toUpperCase()} · ${profile.model}`;
    profileSelect.append(option);
  }

  function startProfile() {
    activeProfile = virtualEquipmentProfiles.find(p => p.deviceId === profileSelect.value) || virtualEquipmentProfiles[0];
    engine = new ScenarioEngine({ device: activeProfile });
    resultHost.textContent = 'Laboratorio listo. Selecciona una operación y comprueba los límites de sus parámetros.';
    capabilityHost.replaceChildren();
    for (const cap of activeProfile.capabilities) {
      const card = document.createElement('div');
      card.className = 'module';
      const title = document.createElement('h3');
      title.textContent = cap.operation;
      const meta = document.createElement('p');
      meta.className = 'muted';
      meta.textContent = `Acceso: ${cap.access.toUpperCase()} · Clase ${cap.safetyClass} · ${cap.parameters?.length || 0} parámetros`;
      card.append(title, meta);
      if (cap.access === 'write') {
        const form = document.createElement('form');
        form.className = 'equipment-operation';
        form.style.cssText = 'display:grid;gap:8px;max-width:560px;margin-top:12px';
        for (const spec of cap.parameters || []) {
          const label = document.createElement('label');
          label.textContent = `${spec.name}${spec.minimum !== undefined ? ` (mín. ${spec.minimum}, máx. ${spec.maximum})` : ''}`;
          let input;
          if (spec.type === 'enum') {
            input = document.createElement('select');
            input.className = 'field';
            for (const value of spec.enum || []) {
              const opt = document.createElement('option');
              opt.value = value; opt.textContent = value; input.append(opt);
            }
          } else {
            input = document.createElement('input');
            input.className = 'field';
            input.type = 'number';
            input.step = spec.type === 'integer' ? '1' : 'any';
            if (spec.minimum !== undefined) input.min = spec.minimum;
            if (spec.maximum !== undefined) input.max = spec.maximum;
            input.value = spec.minimum ?? 0;
          }
          input.name = spec.name;
          input.required = true;
          label.append(input);
          form.append(label);
        }
        const submit = document.createElement('button');
        submit.type = 'submit'; submit.className = 'btn'; submit.textContent = 'Ejecutar en simulador';
        form.append(submit);
        form.addEventListener('submit', event => {
          event.preventDefault();
          const parameters = {};
          for (const spec of cap.parameters || []) {
            const raw = form.elements.namedItem(spec.name).value;
            parameters[spec.name] = spec.type === 'number' || spec.type === 'integer' ? Number(raw) : raw;
          }
          const outcome = engine.apply({ capabilityId: cap.capabilityId, parameters });
          resultHost.textContent = `${outcome.accepted ? 'ACEPTADA' : 'RECHAZADA'} · ${outcome.message} · ${outcome.capabilityId}`;
          resultHost.classList.remove('hidden');
        });
        card.append(form);
      } else {
        const readButton = document.createElement('button');
        readButton.type = 'button'; readButton.className = 'btn secondary'; readButton.textContent = 'Consultar dato simulado';
        readButton.addEventListener('click', () => {
          resultHost.textContent = `Lectura simulada: ${cap.operation}. No se ha consultado ningún dispositivo real.`;
          resultHost.classList.remove('hidden');
        });
        card.append(readButton);
      }
      capabilityHost.append(card);
    }
  }

  profileSelect.addEventListener('change', startProfile);
  page.querySelector('#equipmentReset').addEventListener('click', startProfile);
  navButton.addEventListener('click', () => {
    document.querySelectorAll('.page').forEach(item => item.classList.add('hidden'));
    page.classList.remove('hidden');
    nav.querySelectorAll('[data-page]').forEach(item => item.classList.toggle('active', item === navButton));
    const title = document.getElementById('pageTitle');
    const subtitle = document.getElementById('pageSub');
    if (title) title.textContent = 'Laboratorio universal de equipos';
    if (subtitle) subtitle.textContent = 'Prácticas virtuales multidisciplinares · sin conexión a hardware';
  });
  startProfile();
}
