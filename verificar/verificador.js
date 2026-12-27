/* DermaIndicaciones V1.5 — adaptador de consulta de solo lectura.
 * Configurar SERVICE_URL con el nuevo /exec independiente, nunca el piloto privado.
 * Mantener MODE=PENDIENTE hasta probar el nuevo servicio con datos ficticios.
 * Después de aprobar SIMULACION y pruebas externas, habilitar PRODUCCION
 * exclusivamente con autorización y backend en el modo correspondiente.
 * Nunca publicar tokens, datos clínicos, IDs de Drive o credenciales.
 * QR: https://www.drjuanmaldonado.cl/verificar/#t=TOKEN
 */
(() => {
  'use strict';
  const MODE = 'PRODUCCION';
  const SERVICE_URL = 'https://script.google.com/macros/s/AKfycbyGUUtD3jbEIZpiSEab0uMboEchyIQNg6bfXcMQ9PN1ZcDWaChaHWcA7KlP8RY5GPg5EQ/exec';
  const code = document.getElementById('codigo');
  const file = document.getElementById('pdf-local');
  const button = document.getElementById('verificar');
  const message = document.getElementById('mensaje');
  const tokenPattern = /^[a-f0-9]{64}$/;
  let endpoint;
  try {
    if (!['SIMULACION','PRODUCCION'].includes(MODE)) return;
    endpoint = new URL(SERVICE_URL);
    if (endpoint.origin !== 'https://script.google.com' ||
        !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.pathname) ||
        endpoint.search || endpoint.hash || endpoint.username || endpoint.password) return;
  } catch (_) { return; }
  document.getElementById('estado').textContent = MODE === 'SIMULACION' ? 'SIMULACIÓN · SIN VALIDEZ CLÍNICA' : 'Verificación documental de registro';
  document.getElementById('instruccion').textContent = MODE === 'SIMULACION' ? 'Prueba técnica: utilice exclusivamente el código y PDF ficticios de simulación. No consulte documentos clínicos reales.' : 'Escanee el QR o introduzca el código de verificación. Si dispone del PDF original, puede comprobar también su coincidencia con el respaldo.';
  document.getElementById('ayuda').textContent = MODE === 'SIMULACION' ? 'No introduzca datos de pacientes ni seleccione PDF clínicos. Solo se remite el código ficticio y, opcionalmente, la huella SHA-256 del PDF ficticio al servicio de pruebas.' : 'No ingrese RUT, nombres ni datos clínicos. Solo se remite el código y, si selecciona un PDF, su huella SHA-256 al servicio autorizado de Google.';
  code.disabled = false;
  file.disabled = !window.isSecureContext || !window.crypto || !crypto.subtle;
  if (file.disabled) document.getElementById('pdf-ayuda').textContent = 'La comparación local del PDF no está disponible en este navegador. Puede consultar el código sin comparar el archivo.';
  button.disabled = false;
  const fragment = new URLSearchParams(location.hash.slice(1));
  const tokens = fragment.getAll('t');
  if (tokens.length === 1 && tokenPattern.test(tokens[0])) code.value = tokens[0];
  if (location.hash || location.search) {
    try { history.replaceState(null, '', location.pathname); } catch (_) {}
  }
  function fail(text) {
    message.textContent = text;
    message.hidden = false;
    button.disabled = false;
  }
  async function submit() {
    if (button.disabled) return;
    const token = code.value.trim().toLowerCase();
    if (!tokenPattern.test(token)) {
      fail('Introduzca los 64 caracteres del código de verificación.');
      code.focus(); return;
    }
    const pdf = file.files && file.files[0];
    let digest = '';
    message.hidden = true; button.disabled = true;
    try {
      if (pdf) {
        if (pdf.size < 5 || pdf.size > 10 * 1024 * 1024) throw new Error('size');
        const bytes = await pdf.arrayBuffer();
        const signature = new Uint8Array(bytes.slice(0,5));
        if (String.fromCharCode(...signature) !== '%PDF-') throw new Error('pdf');
        const result = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        digest = Array.from(result,b=>b.toString(16).padStart(2,'0')).join('');
      }
      // POST: el token no aparece en la URL; nunca se adjunta el PDF.
      const form = document.createElement('form');
      form.method = 'POST'; form.action = endpoint.href;
      form.enctype = 'application/x-www-form-urlencoded';
      for (const [name,value] of [['t',token],['h',digest]]) {
        const input = document.createElement('input');
        input.type='hidden'; input.name=name; input.value=value; form.appendChild(input);
      }
      document.body.appendChild(form); code.value=''; file.value='';
      form.submit();
    } catch (_) {
      fail('No se pudo preparar la consulta. Seleccione un PDF original de hasta 10 MB o retire el archivo para consultar solo el código.');
    }
  }
  button.addEventListener('click', submit);
  code.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  window.addEventListener('pageshow', e => { if(e.persisted){button.disabled=false; code.value=''; file.value='';} });
})();