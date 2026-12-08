// Apps Script para la pantalla de la TV: lee tu Google Calendar y una carpeta de fotos de Drive.
// Corre con tu cuenta de Google y no le da acceso a nadie más que a quien tenga la URL + la CLAVE.
// Pegalo en https://script.google.com (Proyecto nuevo), completá las 2 líneas de abajo y publicalo
// como "Aplicación web" (Ejecutar como: Yo, Acceso: Cualquier usuario).

var CLAVE = 'cambia-esto-por-algo-largo-y-secreto';   // la misma que pongas en CONFIG.clave del index.html
var CARPETA_FOTOS = '';  // ID de la carpeta de Drive con las fotos (lo que va después de /folders/ en la URL)

function doGet(e) {
  var p = e.parameter || {};
  if (p.clave !== CLAVE) return json({ error: 'clave incorrecta' });
  if (p.foto) return json(foto(p.foto));
  return json({ eventos: eventos(), fotos: listaFotos() });
}

function eventos() {
  var desde = new Date(), hasta = new Date(desde.getTime() + 48 * 3600 * 1000);
  return CalendarApp.getDefaultCalendar().getEvents(desde, hasta).map(function (ev) {
    return {
      titulo: ev.getTitle(),
      inicio: ev.getStartTime().toISOString(),
      fin: ev.getEndTime().toISOString(),
      todoElDia: ev.isAllDayEvent()
    };
  });
}

function listaFotos() {
  if (!CARPETA_FOTOS) return [];
  var ids = [], it = DriveApp.getFolderById(CARPETA_FOTOS).getFiles();
  while (it.hasNext() && ids.length < 300) {
    var f = it.next();
    if (/^image\//.test(f.getMimeType())) ids.push(f.getId());
  }
  // mezcla el orden
  for (var i = ids.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
  return ids;
}

function foto(id) {
  var f = DriveApp.getFileById(id);
  if (CARPETA_FOTOS && !f.getParents().hasNext()) return { error: 'no encontrada' };
  // Pide a Drive una versión de 1920 px para no mandar la foto original pesada.
  var r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?sz=w1920&id=' + id, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true
  });
  var blob = r.getResponseCode() === 200 ? r.getBlob() : f.getBlob();
  return { tipo: blob.getContentType() || 'image/jpeg', data: Utilities.base64Encode(blob.getBytes()) };
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
