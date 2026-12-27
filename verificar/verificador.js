/* Adaptador para servicio autorizado. Estado inicial: DESHABILITADO.
 * No publicar tokens, credenciales, IDs de Drive/Sheets ni información clínica.
 * Activar únicamente después de desplegar y probar un servicio de consulta externa
 * con autenticación/autorización y minimización de datos. El piloto privado
 * actual NO está autorizado para pacientes o farmacias.
 * URL canónica QR futura: https://www.drjuanmaldonado.cl/verificar/#t=TOKEN
 */
(() => {
  'use strict';
  const ENABLED = false;
  const SERVICE_URL = ''; // URL HTTPS fija de despliegue aprobado de Google Apps Script /exec.
  const code = document.getElementById('codigo');
  const button = document.getElementById('verificar');
  const message = document.getElementById('mensaje');
  const tokenPattern = /^[a-f0-9]{64}$/;
  let endpoint;
  try {
    if (!ENABLED) return;
    endpoint = new URL(SERVICE_URL);
    if (endpoint.origin !== 'https://script.google.com' ||
        !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint.pathname) ||
        endpoint.search || endpoint.hash || endpoint.username || endpoint.password) return;
  } catch (_) { return; }
  document.getElementById('estado').textContent = 'Servicio de consulta habilitado';
  document.getElementById('instruccion').textContent = 'Introduzca el código de verificación o escanee el QR del documento para continuar al servicio seguro.';
  document.getElementById('ayuda').textContent = 'No ingrese RUT, nombres ni datos clínicos. El código se utiliza únicamente para iniciar la consulta en el servicio autorizado.';
  code.disabled = false;
  button.disabled = false;
  const fragment = new URLSearchParams(location.hash.slice(1));
  const tokens = fragment.getAll('t');
  if (tokens.length === 1 && tokenPattern.test(tokens[0])) code.value = tokens[0];
  if (location.hash) history.replaceState(null, '', location.pathname);
  function submit() {
    const token = code.value.trim().toLowerCase();
    if (!tokenPattern.test(token)) {
      message.textContent = 'Código incorrecto. Introduzca los 64 caracteres del código de verificación.';
      message.hidden = false; code.focus(); return;
    }
    // El servicio realizará su propia autorización y devolverá el resultado real.
    // No se hace una consulta al registro desde GitHub Pages.
    const target = new URL(endpoint.href);
    target.searchParams.set('t', token);
    code.value = '';
    location.assign(target.href);
  }
  button.addEventListener('click', submit);
  code.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
})();