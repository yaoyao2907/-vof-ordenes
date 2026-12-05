/**
 * VOF Órdenes – puente entre la página de GitHub y el Google Drive de Yair.
 * Corre con TU cuenta ("Ejecutar como: yo"), así que los analistas no inician sesión:
 * la página manda la clave del equipo y este script le devuelve los archivos de VOF CAMP.
 *
 * Además:
 *  - guarda lo que el equipo marca en la página (checklist de Validar IA, novedades de videos)
 *    en el archivo "vof_pagina_datos.json" dentro de VOF CAMP, para que todos vean lo mismo;
 *  - llama a la IA (Gemini, OpenRouter, Cloudflare) con las claves guardadas aquí, rotando
 *    sola de clave cuando una se queda sin cupo. Los analistas nunca ven las claves.
 *
 * Propiedades del script (Configuración del proyecto → Propiedades del script):
 *   CLAVE_EQUIPO  la clave que escriben los analistas en la página
 *   CLAVE_ADMIN   tu clave para cambiar las claves de IA desde la página
 */

// Carpetas de VOF CAMP que la página puede leer (las mismas de siempre)
var CARPETAS = {
  '1jU_HN4gxf3tzOAeyxKnxpwQ6xah7T8PF': 'RESULTADO',
  '1Tw3kYQt7lgzFfrJ6d3qnmZXeejOEYRNC': 'ORDENES',
  '19opjY75bx_G5XCfeF72Vyd3dLfKgttIJ': 'CAMBIOS REALIZADOS',
  '1EuXjhfuWCKHaDk1sWxoQWWlHvi5RqyFQ': 'VIDEOS',
  '18b0gbG_MGH0YKDzOBpgmHR210RjlmZDV': 'VALIDACION DE FOTOS'
};
var ARCHIVO_DATOS = 'vof_pagina_datos.json';

var PROVEEDORES = {
  gemini:     { nombre: 'Google Gemini', modelo: 'gemini-flash-latest', max: 16 },
  groq:       { nombre: 'Groq', modelo: 'meta-llama/llama-4-scout-17b-16e-instruct', max: 5 },
  openrouter: { nombre: 'OpenRouter', modelo: 'qwen/qwen2.5-vl-72b-instruct:free', max: 6 },
  cloudflare: { nombre: 'Cloudflare Workers AI', modelo: '@cf/meta/llama-3.2-11b-vision-instruct', max: 1 }
};
var ORDEN_PROV = ['gemini', 'groq', 'openrouter', 'cloudflare'];
var MODELOS_VIEJOS = { 'gemini-2.5-flash': 1, 'gemini-2.0-flash': 1, 'gemini-1.5-flash': 1 };  // Google los quitó: se cambian solos al nuevo

function doGet() {
  return ContentService.createTextOutput('VOF Órdenes: el puente está activo.');
}

function doPost(e) {
  var r, q;
  try {
    q = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    // el robot de GitHub entra solo con la clave de administrador y solo a VOF CAMP
    if (String(q.accion || '').indexOf('robot_') === 0) {
      if (!esAdmin(q.admin)) { Utilities.sleep(1500); return salida({ ok: false, codigo: 'clave', error: 'Clave de administrador incorrecta.' }); }
      return salida(robot(q));
    }
    var clave = props.getProperty('CLAVE_EQUIPO');
    if (!clave) throw new Error('Falta la propiedad CLAVE_EQUIPO en el Apps Script.');
    if (q.clave !== clave) {
      Utilities.sleep(1500);
      return salida({ ok: false, codigo: 'clave', error: 'Clave del equipo incorrecta.' });
    }
    switch (q.accion) {
      case 'ping':     r = { ok: true, ia: resumenClaves() }; break;
      case 'listar':   r = listar(q.carpeta); break;
      case 'bajar':    r = bajar(q.id); break;
      case 'db_get':   r = dbGet(q.ruta); break;
      case 'db_lista': r = dbLista(q.coleccion); break;
      case 'db_set':   r = dbSet(q.ruta, q.datos); break;
      case 'db_del':   r = dbSet(q.ruta, null); break;
      case 'ia':       r = ia(q.texto, q.imagenes || []); break;
      case 'pdf_publico':  r = pdfPublico(q.id); break;
      case 'pdfs_publicar': r = pdfsPublicar(q.ids || []); break;
      case 'fotos_listar': r = fotosListar(q.orden); break;
      case 'fotos_bajar':  r = fotosBajar(q.orden); break;
      case 'foto_bajar':   r = fotoBajar(q.ids); break;
      case 'fotos_archivar': r = fotosArchivar(q.orden); break;
      case 'tomar':        r = tomar(q.orden, q.quien, q.soltar, q.forzar ? q.admin : null); break;
      case 'admin_ok':     r = { ok: true, valido: esAdmin(q.admin) }; break;
      case 'fotos_subir':  r = { ok: true, apagado: true }; break;   // ya no se guardan fotos en Drive
      case 'act_correr':  r = actCorrer(); break;
      case 'act_estado':  r = actEstado(); break;
      case 'claves_ver':     r = { ok: true, ia: resumenClaves() }; break;
      case 'claves_guardar': r = guardarClaves(q.admin, q.cambios || {}); break;
      default: throw new Error('Acción desconocida: ' + q.accion);
    }
  } catch (err) {
    r = { ok: false, error: String(err && err.message || err) };
    try { console.error('Falló "' + (q && q.accion) + '": ' + r.error); } catch (e2) {}   // sale en Ejecuciones
  }
  return salida(r);
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- Drive ---------------- */
/* Deja un acta PDF de VOF CAMP como "cualquiera con el enlace puede ver", para abrirla rápido sin permisos. */
function pdfPublico(id) {
  var f = DriveApp.getFileById(id);
  if (!dentroDeVof(f)) throw new Error('Ese archivo no está en VOF CAMP.');
  if (!/\.pdf$/i.test(f.getName())) throw new Error('Solo se comparten actas PDF.');
  if (f.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, url: 'https://drive.google.com/file/d/' + id + '/preview' };
}

function pdfsPublicar(ids) {
  var ok = [];
  ids.slice(0, 150).forEach(function (id) { try { pdfPublico(id); ok.push(id); } catch (e) {} });
  return { ok: true, ids: ok };
}

/* ===== Actualizar manual: lanza la "Corrida completa" del robot en GitHub (siempre CORRIGIENDO cobros en SIPREM) =====
   Necesita la propiedad GITHUB_TOKEN: un token "fine-grained" de GitHub con permiso Actions: Read and write
   solo sobre el repositorio yaoyao2907/vof-robot. */
var GH_REPO = 'yaoyao2907/vof-robot', GH_FLUJO = 'corrida.yml';
function gh(metodo, ruta, cuerpo) {
  var t = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!t) throw new Error('Falta la propiedad GITHUB_TOKEN en el Apps Script.');
  var op = { method: metodo, muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' } };
  if (cuerpo) { op.contentType = 'application/json'; op.payload = JSON.stringify(cuerpo); }
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + GH_REPO + ruta, op), c = r.getResponseCode();
  if (c >= 300) throw new Error('GitHub respondió ' + c + ': ' + r.getContentText().slice(0, 200));
  return c === 204 ? {} : JSON.parse(r.getContentText() || '{}');
}
function actCorrer() {
  var e = actEstado();
  if (e.corriendo) return { ok: true, yaCorria: true, estado: e };
  gh('post', '/actions/workflows/' + GH_FLUJO + '/dispatches', { ref: 'main', inputs: { corregir_cobros: 'si' } });
  return { ok: true, lanzada: true };
}
// ===== Robot automático cada 30 min (6:00 a.m. a 10:30 p.m., hora Colombia) =====
// Correr UNA vez a mano la función programarRobot() desde el editor de Apps Script.
function programarRobot() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'robotAuto') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('robotAuto').timeBased().everyMinutes(30).create();
  return 'Listo: el robot se dispara cada 30 minutos';
}
function quitarRobot() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'robotAuto') ScriptApp.deleteTrigger(t);
  });
}
function robotAuto() {
  var h = Number(Utilities.formatDate(new Date(), 'America/Bogota', 'H')),
      m = Number(Utilities.formatDate(new Date(), 'America/Bogota', 'm'));
  if (h < 6 || h > 22 || (h === 22 && m > 40)) return;          // fuera de horario
  // Robot 2 (fotos): corre aparte, no choca con SIPREM
  try {
    var f = (gh('get', '/actions/workflows/fotos.yml/runs?per_page=1').workflow_runs || [])[0];
    if (!f || f.status === 'completed') gh('post', '/actions/workflows/fotos.yml/dispatches', { ref: 'main' });
  } catch (e) {}
  if (actEstado().corriendo) return;                            // ya hay una corriendo
  gh('post', '/actions/workflows/' + GH_FLUJO + '/dispatches',
     { ref: 'main', inputs: { corregir_cobros: 'si', modo: 'ligera' } });
}

function actEstado() {
  var runs = (gh('get', '/actions/workflows/' + GH_FLUJO + '/runs?per_page=10').workflow_runs) || [];
  var ult = runs[0], ok = runs.filter(function (x) { return x.conclusion === 'success'; })[0];
  var dur = ok ? (new Date(ok.updated_at) - new Date(ok.run_started_at || ok.created_at)) : 10 * 60000;
  var r = { ok: true, ultimaOk: ok ? ok.updated_at : null, corriendo: false, pct: 0, paso: '', url: ult ? ult.html_url : '' };
  if (!ult) return r;
  r.estado = ult.status; r.conclusion = ult.conclusion; r.inicio = ult.run_started_at || ult.created_at;
  if (ult.status !== 'completed') {
    r.corriendo = true;
    var jobs = (gh('get', '/actions/runs/' + ult.id + '/jobs').jobs) || [], pasos = jobs.length ? (jobs[0].steps || []) : [];
    var hechos = pasos.filter(function (p) { return p.status === 'completed'; }).length;
    var act = pasos.filter(function (p) { return p.status === 'in_progress'; })[0];
    r.paso = act ? act.name : (ult.status === 'queued' ? 'En cola' : '');
    var porPasos = pasos.length ? hechos / pasos.length : 0, porTiempo = Math.min(0.97, (Date.now() - new Date(r.inicio)) / dur);
    r.pct = Math.round(100 * Math.max(porPasos * 0.4, porTiempo));
  } else r.pct = 100;
  return r;
}

function listar(idCarpeta) {
  if (!CARPETAS[idCarpeta]) throw new Error('Carpeta no permitida.');
  var cache = CacheService.getScriptCache(), k = 'lst_' + idCarpeta;
  var n = cache.get(k + '_n');
  if (n) {                                   // lista guardada hace menos de 1 minuto
    var partes = cache.getAll(Array.apply(null, Array(+n)).map(function (_, i) { return k + '_' + i; }));
    var txt = '', completo = true;
    for (var i = 0; i < +n; i++) { if (partes[k + '_' + i] == null) { completo = false; break; } txt += partes[k + '_' + i]; }
    if (completo) return { ok: true, files: JSON.parse(txt) };
  }
  var it = DriveApp.getFolderById(idCarpeta).getFiles(), l = [];
  while (it.hasNext()) {
    var f = it.next();
    l.push({ id: f.getId(), title: f.getName(), modifiedTime: f.getLastUpdated().toISOString(), fileSize: String(f.getSize()) });
  }
  l.sort(function (a, b) { return a.modifiedTime < b.modifiedTime ? 1 : -1; });
  var s = JSON.stringify(l), trozos = {}, t = 0;
  for (var p = 0; p < s.length; p += 90000) trozos[k + '_' + (t++)] = s.substring(p, p + 90000);
  if (t <= 40) { trozos[k + '_n'] = String(t); cache.putAll(trozos, 60); }
  return { ok: true, files: l };
}

function bajar(id) {
  var f = DriveApp.getFileById(id), ok = false, padres = f.getParents();
  while (padres.hasNext()) { if (CARPETAS[padres.next().getId()]) { ok = true; break; } }
  if (!ok) throw new Error('Ese archivo no está en VOF CAMP.');
  return { ok: true, nombre: f.getName(), blob: Utilities.base64Encode(f.getBlob().getBytes()) };
}

/* ---------------- fotos de las actas: VOF CAMP/FOTOS/<orden>/foto_001.jpg … y acta.jpg ---------------- */
function vofCamp() { return DriveApp.getFolderById(Object.keys(CARPETAS)[0]).getParents().next(); }
function carpetaPorId(prop) {          // id guardado en las propiedades, si la carpeta sigue viva
  var id = PropertiesService.getScriptProperties().getProperty(prop);
  if (!id) return null;
  try { var c = DriveApp.getFolderById(id); return c.isTrashed() ? null : c; } catch (e) { return null; }
}
function conCandado(fn) {            // evita que dos llamadas al tiempo creen carpetas o archivos repetidos
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function carpetaFOTOS() {
  var c = carpetaPorId('FOTOS_ID');
  if (c) return c;
  return conCandado(function () {
    var c2 = carpetaPorId('FOTOS_ID');
    if (c2) return c2;
    var raiz = vofCamp(), it = raiz.getFoldersByName('FOTOS');
    c2 = it.hasNext() ? it.next() : raiz.createFolder('FOTOS');
    PropertiesService.getScriptProperties().setProperty('FOTOS_ID', c2.getId());
    return c2;
  });
}
function ordenOk(orden) {
  if (!/^\d{6,12}$/.test(String(orden))) throw new Error('Orden no válida: "' + orden + '".');
  return String(orden);
}
function carpetaFotos(orden, crear) {
  orden = ordenOk(orden);
  var F = carpetaFOTOS(), it = F.getFoldersByName(orden);
  if (it.hasNext()) return it.next();
  if (!crear) return null;
  return conCandado(function () {
    var it2 = F.getFoldersByName(orden);
    return it2.hasNext() ? it2.next() : F.createFolder(orden);
  });
}
var NOMBRE_FOTO = /^(foto_\d{1,4}|acta\d?)\.jpg$/i;
function fotosDe(c) {
  var l = [], it = c.getFiles();
  while (it.hasNext()) { var f = it.next(); if (NOMBRE_FOTO.test(f.getName())) l.push(f); }
  l.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
  return l;
}
function fotosListar(orden) {
  var c = carpetaFotos(orden, false), out = { ok: true, fotos: [], acta: null };
  if (!c) return out;
  fotosDe(c).forEach(function (f) {
    var n = f.getName();
    if (/^acta\d?\.jpg$/i.test(n)) { if (!out.actaNom || n > out.actaNom) { out.acta = f.getId(); out.actaNom = n; } }  // la versión más nueva del acta recortada
    else out.fotos.push({ nombre: n, id: f.getId() });
  });
  return out;
}
function fotoBajar(ids) {            // solo entrega archivos que estén dentro de VOF CAMP/FOTOS/<orden>
  var F = carpetaFOTOS().getId();
  return { ok: true, fotos: (ids || []).slice(0, 6).map(function (id) {
    var f = DriveApp.getFileById(id), p = f.getParents(), ok = false;
    while (p.hasNext()) { var pp = p.next().getParents(); while (pp.hasNext()) if (pp.next().getId() === F) ok = true; }
    if (!ok || !NOMBRE_FOTO.test(f.getName())) throw new Error('Ese archivo no es una foto de VOF CAMP/FOTOS.');
    return { id: id, nombre: f.getName(), blob: Utilities.base64Encode(f.getBlob().getBytes()) };
  }) };
}
function fotosArchivar(orden) {      // orden liberada que volvió: las fotos viejas quedan aparte, no se borran
  var c = carpetaFotos(orden, false);
  if (!c) return { ok: true, archivada: false };
  c.setName(ordenOk(orden) + ' (antes de liberar ' + Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd HHmm') + ')');
  return { ok: true, archivada: true };
}
function fotosBajar(orden) {         // (versión anterior de la página)
  var c = carpetaFotos(orden, false);
  if (!c) return { ok: true, fotos: [] };
  return { ok: true, fotos: fotosDe(c).filter(function (f) { return !/^acta/i.test(f.getName()); }).map(function (f) {
    return { nombre: f.getName(), blob: Utilities.base64Encode(f.getBlob().getBytes()) };
  }) };
}
function fotosSubir(orden, fotos) {
  if (!fotos || !fotos.length) throw new Error('No llegó ninguna foto.');
  var c = carpetaFotos(orden, true), hay = {};
  fotosDe(c).forEach(function (f) { hay[f.getName().toLowerCase()] = 1; });
  var n = 0;
  fotos.forEach(function (x) {
    var nom = String(x.nombre || '');
    if (!NOMBRE_FOTO.test(nom)) throw new Error('Nombre de foto no válido: ' + nom);
    if (hay[nom.toLowerCase()]) return;                       // no se repite una foto ya guardada
    var bytes = Utilities.base64Decode(String(x.blob || ''));
    if (!bytes.length) throw new Error('La foto ' + nom + ' llegó vacía.');
    c.createFile(Utilities.newBlob(bytes, 'image/jpeg', nom));
    hay[nom.toLowerCase()] = 1; n++;
  });
  return { ok: true, guardadas: n, total: Object.keys(hay).length };
}

/* ---------------- datos compartidos de la página ---------------- */
function archivoDatos() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('DATOS_ID');
  if (id) { try { var f0 = DriveApp.getFileById(id); if (!f0.isTrashed()) return f0; } catch (e) {} }
  return conCandado(function () {
    var id2 = props.getProperty('DATOS_ID');
    if (id2) { try { var f1 = DriveApp.getFileById(id2); if (!f1.isTrashed()) return f1; } catch (e) {} }
    var raiz = vofCamp(), it = raiz.getFilesByName(ARCHIVO_DATOS), l = [];
    while (it.hasNext()) l.push(it.next());
    if (!l.length) { var nf = raiz.createFile(ARCHIVO_DATOS, '{}', MimeType.PLAIN_TEXT); props.setProperty('DATOS_ID', nf.getId()); return nf; }
    // si quedaron varios archivos repetidos, se juntan en el más grande y los otros se renombran (no se borra nada)
    l.sort(function (a, b) { return b.getSize() - a.getSize(); });
    var ppal = l[0], d = {};
    try { d = JSON.parse(ppal.getBlob().getDataAsString() || '{}'); } catch (e) { d = {}; }
    l.slice(1).forEach(function (f) {
      var o = {};
      try { o = JSON.parse(f.getBlob().getDataAsString() || '{}'); } catch (e) { o = {}; }
      Object.keys(o).forEach(function (k) { if (!d.hasOwnProperty(k) || ((o[k] || {}).t || 0) > ((d[k] || {}).t || 0)) d[k] = o[k]; });
      f.setName('vof_pagina_datos (repetido, no usar).json');
    });
    if (l.length > 1) ppal.setContent(JSON.stringify(d));
    props.setProperty('DATOS_ID', ppal.getId());
    return ppal;
  });
}
function leerDatos() {
  try { return JSON.parse(archivoDatos().getBlob().getDataAsString() || '{}'); } catch (e) { return {}; }
}
function dbGet(ruta) {
  var d = leerDatos();
  return { ok: true, existe: d.hasOwnProperty(ruta), datos: d[ruta] || null };
}
function dbLista(col) {
  var d = leerDatos(), out = [], pre = col + '/';
  Object.keys(d).forEach(function (k) {
    if (k.indexOf(pre) === 0 && k.split('/').length === 2) out.push({ id: k.split('/')[1], datos: d[k] });
  });
  return { ok: true, docs: out };
}
function dbSet(ruta, datos) {
  if (!/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(String(ruta))) throw new Error('Ruta no válida.');
  if (/^snap/.test(ruta)) return { ok: true };            // copias de la versión de Claude: no se guardan aquí
  var f = archivoDatos();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = {};
    try { d = JSON.parse(f.getBlob().getDataAsString() || '{}'); } catch (e) { d = {}; }
    if (datos === null) delete d[ruta]; else d[ruta] = datos;
    f.setContent(JSON.stringify(d));
  } finally { lock.releaseLock(); }
  return { ok: true };
}

/* ---------------- robot de GitHub: listar, bajar, subir y mandar a la papelera archivos de VOF CAMP ---------------- */
function robotCarpeta(ruta, crear) {
  var c = vofCamp();
  String(ruta || '').split('/').filter(function (x) { return x; }).forEach(function (n) {
    var it = c.getFoldersByName(n);
    if (it.hasNext()) c = it.next();
    else if (crear) c = c.createFolder(n);
    else throw new Error('No existe la carpeta ' + ruta + ' en VOF CAMP.');
  });
  return c;
}
function dentroDeVof(f) {             // solo archivos que estén dentro de VOF CAMP
  var raiz = vofCamp().getId(), cola = [f], n = 0;
  while (cola.length && n++ < 40) {
    var p = cola.shift().getParents();
    while (p.hasNext()) { var x = p.next(); if (x.getId() === raiz) return true; cola.push(x); }
  }
  return false;
}
function robot(q) {
  try {
    if (q.accion === 'robot_ia') return ia(q.texto, q.imagenes || []);   // robot de fotos: lee seriales con la IA
    if (q.accion === 'robot_lista') {
      var c = robotCarpeta(q.ruta, false), it = c.getFiles(), l = [];
      while (it.hasNext()) { var f = it.next(); l.push({ nombre: f.getName(), id: f.getId(), t: f.getLastUpdated().getTime(), size: f.getSize() }); }
      return { ok: true, archivos: l };
    }
    if (q.accion === 'robot_bajar') {
      var fb = DriveApp.getFileById(q.id);
      if (!dentroDeVof(fb)) throw new Error('Ese archivo no está en VOF CAMP.');
      return { ok: true, nombre: fb.getName(), t: fb.getLastUpdated().getTime(), b64: Utilities.base64Encode(fb.getBlob().getBytes()) };
    }
    if (q.accion === 'robot_subir') {
      var cs = robotCarpeta(q.ruta, true), nom = String(q.nombre || '');
      if (!nom || /[\/]/.test(nom)) throw new Error('Nombre no válido.');
      var viejos = cs.getFilesByName(nom);
      var nuevo = cs.createFile(Utilities.newBlob(Utilities.base64Decode(String(q.b64 || '')), q.tipo || 'application/octet-stream', nom));
      if (/\.pdf$/i.test(nom)) { try { nuevo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {} }
      while (viejos.hasNext()) { var v = viejos.next(); if (v.getId() !== nuevo.getId()) v.setTrashed(true); }   // la versión anterior queda en la papelera
      return { ok: true, id: nuevo.getId() };
    }
    if (q.accion === 'robot_papelera') {
      var fp = DriveApp.getFileById(q.id);
      if (!dentroDeVof(fp)) throw new Error('Ese archivo no está en VOF CAMP.');
      fp.setTrashed(true);
      return { ok: true };
    }
    throw new Error('Acción del robot desconocida: ' + q.accion);
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
}

/* ---------------- quién está revisando cada orden (vlock/<orden>) ---------------- */
var LOCK_MIN = 3;          // si la página no renueva en 3 minutos (pestaña cerrada), la orden queda libre
function esAdmin(c) {
  var a = PropertiesService.getScriptProperties().getProperty('CLAVE_ADMIN');
  return !!a && c === a;
}
function tomar(orden, quien, soltar, admin) {
  orden = ordenOk(orden);
  quien = String(quien || '').trim();
  if (!quien) throw new Error('Falta el nombre del analista.');
  if (admin !== null && admin !== undefined && !esAdmin(admin)) throw new Error('Clave de administrador incorrecta.');
  var ruta = 'vlock/' + orden, ahora = Date.now();
  var f = archivoDatos(), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = {};
    try { d = JSON.parse(f.getBlob().getDataAsString() || '{}'); } catch (e) { d = {}; }
    var cur = d[ruta], vivo = cur && (ahora - (cur.t || 0)) < LOCK_MIN * 60000;
    if (soltar) {
      if (cur && (cur.por === quien || admin)) { delete d[ruta]; f.setContent(JSON.stringify(d)); }
      return { ok: true, tomada: false };
    }
    if (vivo && cur.por !== quien && !admin) return { ok: true, tomada: false, por: cur.por, desde: cur.desde || cur.t };
    // cada analista compromete UNA sola orden: se le sueltan las otras que tuviera
    Object.keys(d).forEach(function (k) { if (k.indexOf('vlock/') === 0 && k !== ruta && d[k] && d[k].por === quien) delete d[k]; });
    d[ruta] = { por: quien, t: ahora, desde: (vivo && cur.por === quien && cur.desde) || ahora };
    f.setContent(JSON.stringify(d));
    return { ok: true, tomada: true, por: quien };
  } finally { lock.releaseLock(); }
}

/* ---------------- IA ---------------- */
function claves() {
  var c = {};
  try { c = JSON.parse(PropertiesService.getScriptProperties().getProperty('CLAVES_IA') || '{}'); } catch (e) { c = {}; }
  ORDEN_PROV.forEach(function (p) {
    c[p] = c[p] || {};
    c[p].claves = (c[p].claves || []).concat(['', '', '', '', '']).slice(0, 5);
    if (!c[p].modelo || MODELOS_VIEJOS[c[p].modelo]) c[p].modelo = PROVEEDORES[p].modelo;
  });
  return c;
}
function resumenClaves() {          // lo que ve la página: cuántas hay, nunca las claves
  var c = claves(), r = {};
  ORDEN_PROV.forEach(function (p) {
    r[p] = { nombre: PROVEEDORES[p].nombre, modelo: c[p].modelo, cuenta: c[p].cuenta || '',
             guardadas: c[p].claves.map(function (x) { return !!x; }) };
  });
  return r;
}
function guardarClaves(admin, cambios) {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('CLAVE_ADMIN') || admin !== props.getProperty('CLAVE_ADMIN')) {
    Utilities.sleep(1500);
    return { ok: false, codigo: 'admin', error: 'Clave de administrador incorrecta.' };
  }
  var c = claves();
  ORDEN_PROV.forEach(function (p) {
    var x = cambios[p];
    if (!x) return;
    (x.claves || []).forEach(function (v, i) {
      if (v === '-') c[p].claves[i] = '';           // "-" borra la clave
      else if (v) c[p].claves[i] = String(v).trim(); // vacío: se deja la que estaba
    });
    if (x.modelo) c[p].modelo = String(x.modelo).trim();
    if (x.cuenta !== undefined && x.cuenta !== '') c[p].cuenta = String(x.cuenta).trim();
  });
  props.setProperty('CLAVES_IA', JSON.stringify(c));
  return { ok: true, ia: resumenClaves() };
}

function pedirIA(p, clave, cfg, texto, imgs) {
  var r, j, url, cuerpo, cab = { 'Content-Type': 'application/json' };
  if (p === 'gemini') {
    var parts = [{ text: texto }].concat(imgs.map(function (b) { return { inline_data: { mime_type: 'image/jpeg', data: b } }; }));
    url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cfg.modelo) + ':generateContent?key=' + encodeURIComponent(clave);
    cuerpo = { contents: [{ role: 'user', parts: parts }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } };
  } else {
    var cont = [{ type: 'text', text: texto }].concat(imgs.map(function (b) { return { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + b } }; }));
    url = p === 'openrouter' ? 'https://openrouter.ai/api/v1/chat/completions'
        : p === 'groq' ? 'https://api.groq.com/openai/v1/chat/completions'
        : 'https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(cfg.cuenta || '') + '/ai/v1/chat/completions';
    cab.Authorization = 'Bearer ' + clave;
    if (p === 'openrouter') cab['X-Title'] = 'VOF Ordenes';
    cuerpo = { model: cfg.modelo, temperature: 0, max_tokens: 1500, messages: [{ role: 'user', content: cont }] };
  }
  r = UrlFetchApp.fetch(url, { method: 'post', headers: cab, payload: JSON.stringify(cuerpo), muteHttpExceptions: true });
  var st = r.getResponseCode();
  try { j = JSON.parse(r.getContentText()); } catch (e) { j = {}; }
  if (st >= 300) {
    var m = (j.error && (j.error.message || j.error)) || (j.errors && j.errors[0] && j.errors[0].message) || ('HTTP ' + st);
    throw { st: st, msg: String(m).substring(0, 200) };
  }
  if (p === 'gemini') return ((((j.candidates || [])[0] || {}).content || {}).parts || []).map(function (x) { return x.text || ''; }).join('');
  var msg = ((j.choices || [])[0] || {}).message || {};
  return typeof msg.content === 'string' ? msg.content : (msg.content || []).map(function (x) { return x.text || ''; }).join('');
}
function aJson(t) {
  var m = /\{[\s\S]*\}/.exec(String(t || ''));
  if (!m) throw { msg: 'La IA no devolvió JSON' };
  return JSON.parse(m[0]);
}
function juntar(a, b) {
  if (!a) return b;
  var o = { fotos: (a.fotos || []).concat(b.fotos || []), lecturas: {} }, la = a.lecturas || {}, lb = b.lecturas || {};
  Object.keys(lb).forEach(function (k) { o.lecturas[k] = lb[k]; });
  Object.keys(la).forEach(function (k) { var v = la[k]; if (v !== null && v !== '' && !(Array.isArray(v) && !v.length)) o.lecturas[k] = v; });
  return o;
}
function ia(texto, imgs) {
  var c = claves(), cache = CacheService.getScriptCache(), ult = '';
  for (var pi = 0; pi < ORDEN_PROV.length; pi++) {
    var p = ORDEN_PROV[pi], cfg = c[p], max = PROVEEDORES[p].max;
    for (var i = 0; i < 5; i++) {
      var k = cfg.claves[i];
      if (!k || cache.get('frio_' + p + i)) continue;
      try {
        var res = null;
        if (imgs.length > max) {                         // este proveedor acepta menos fotos: se parte el lote
          var base = +((/numera desde (\d+)/.exec(texto) || [0, 1])[1]);
          for (var x = 0; x < imgs.length; x += max) {
            var lote = imgs.slice(x, x + max);
            var tx = texto.replace(/\nOjo: van las fotos[^\n]*/, '') + '\nOjo: van las fotos ' + (base + x) + ' a ' + (base + x + lote.length - 1) + '; numera desde ' + (base + x) + '.';
            res = juntar(res, aJson(pedirIA(p, k, cfg, tx, lote)));
          }
        } else {
          res = aJson(pedirIA(p, k, cfg, texto, imgs));
        }
        return { ok: true, datos: res, usado: PROVEEDORES[p].nombre + ' · clave ' + (i + 1), aviso: ult };
      } catch (e) {
        var st = e && e.st;
        // sin cupo: 10 minutos; clave mala: 6 horas; otro error: 2 minutos
        cache.put('frio_' + p + i, '1', st === 429 ? 600 : (st === 401 || st === 403) ? 21600 : 120);
        ult = PROVEEDORES[p].nombre + ' clave ' + (i + 1) + ': ' + ((e && (e.msg || e.message)) || 'falló');
      }
    }
  }
  return { ok: false, codigo: 'sin_cupo', error: ult ? 'Todas las claves fallaron o están sin cupo. Última: ' + ult : 'No hay claves de IA guardadas.' };
}

/** Ejecútala una vez desde el editor para dar los permisos de Drive y de internet. */
function probar() {
  Logger.log(listar('1jU_HN4gxf3tzOAeyxKnxpwQ6xah7T8PF').files.slice(0, 3));
  Logger.log('Carpeta FOTOS: ' + carpetaFOTOS().getUrl());
  Logger.log('Archivo de datos: ' + archivoDatos().getUrl());
  Logger.log(UrlFetchApp.fetch('https://www.google.com').getResponseCode());
}
