// Agenda ING: esta semana y la próxima, de lunes a viernes.
// Lee el calendario del iPhone. No modifica ni envía nada.

const OMITIR = ["Cumpleaños"];   // calendarios que no se muestran
const OMITIR_EVENTOS = ["Feriado Bancario"];

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie"];
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
  "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const C = h => new Color(h);
const FUERTE = { titulo: "#1F3864", fondo: "#EEF2F9", franja: "#1F3864", dia: "#FFFFFF", hora: "#1F3864", texto: "#0F73BA" };
const TENUE = { titulo: "#5F7396", fondo: "#F8FAFD", franja: "#DCE4F1", dia: "#465C86", hora: "#465C86", texto: "#3F7FB0" };
const HOY = { titulo: "#1F3864", fondo: "#C9D6EC", franja: "#2E5395", dia: "#FFFFFF", hora: "#1F3864", texto: "#0B5C97" };

const masDias = (f, n) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);
const dos = n => String(n).padStart(2, "0");
const hora = f => dos(f.getHours()) + ":" + dos(f.getMinutes());

// Al tocar los días se abre la agenda recién leída; al tocar la línea del mes, el Calendario
let ABRIR = "scriptable:///run?scriptName=Agenda%20ING";
try { ABRIR = URLScheme.forRunningScript() || ABRIR; } catch (e) {}

const ahora = new Date();
const hoy = masDias(ahora, 0);
const lunes = masDias(hoy, -((hoy.getDay() + 6) % 7));

// Una sola palabra: se omite "reunión" o "visita" y se muestra lo que sigue
const OCULTAR = ["reunion", "visita"];
const NEXOS = ["con", "de", "del", "a", "al", "en", "por", "para", "el", "la", "los", "las", "–", "—", "-"];
const sinTilde = x => x.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");

function corto(t) {
  let p = (t || "Sin título").trim().split(/\s+/);
  if (p.length > 1 && OCULTAR.includes(sinTilde(p[0]))) {
    p = p.slice(1);
    while (p.length > 1 && NEXOS.includes(p[0])) p = p.slice(1);
  }
  let r = p[0].replace(/[,:;.]+$/, "");
  if (r.length <= 3 && p[1]) r += " " + p[1];
  return r.charAt(0).toUpperCase() + r.slice(1);
}

function delDia(eventos, dia) {
  const fin = masDias(dia, 1);
  const lista = eventos
    .filter(e => e.isAllDay
      ? e.startDate < fin && (e.endDate > dia || e.startDate >= dia)
      : e.startDate >= dia && e.startDate < fin)
    .sort((a, b) => (b.isAllDay ? 1 : 0) - (a.isAllDay ? 1 : 0) || a.startDate - b.startDate);
  // El mismo compromiso guardado en dos calendarios se muestra una vez
  const unicos = [];
  for (const e of lista) {
    const t = (e.title || "").trim().toLowerCase();
    const repetido = unicos.some(u => {
      const v = (u.title || "").trim().toLowerCase();
      return u.isAllDay === e.isAllDay && (e.isAllDay || u.startDate.getTime() === e.startDate.getTime())
        && (v.startsWith(t) || t.startsWith(v));
    });
    if (!repetido) unicos.push(e);
  }
  return unicos;
}

function mes(ini) {
  const fin = masDias(ini, 4);
  return ini.getMonth() === fin.getMonth()
    ? MESES[ini.getMonth()] + " " + ini.getFullYear()
    : MESES[ini.getMonth()] + " – " + MESES[fin.getMonth()];
}

function linea(padre, texto, fuente, color) {
  const s = padre.addStack();
  s.setPadding(0, 4, 0, 2);
  const t = s.addText(texto);
  t.font = fuente;
  t.textColor = C(color);
  t.lineLimit = 1;
  t.minimumScaleFactor = 0.7;
  s.addSpacer();
}

function columna(fila, dia, i, eventos, base, ancho, alto) {
  const p = dia.getTime() === hoy.getTime() ? HOY : base;
  const col = fila.addStack();
  col.layoutVertically();
  col.size = new Size(ancho, alto);
  col.backgroundColor = C(p.fondo);
  col.cornerRadius = 9;

  const cab = col.addStack();
  cab.size = new Size(ancho, 23);
  cab.backgroundColor = C(p.franja);
  cab.centerAlignContent();
  const mesNuevo = i > 0 && dia.getDate() <= i && dia.getMonth() !== masDias(dia, -i).getMonth()
    && masDias(dia, -1).getMonth() !== dia.getMonth();
  const n = cab.addText(DIAS[i] + " " + dia.getDate() + (mesNuevo ? " " + MESES[dia.getMonth()].slice(0, 3).toLowerCase() : ""));
  n.font = Font.boldSystemFont(12);
  n.textColor = C(p.dia);
  n.lineLimit = 1;
  n.minimumScaleFactor = 0.75;

  col.addSpacer(4);
  let lista = delDia(eventos, dia);
  const libre = alto - 23 - 4;
  const usa = (l, n) => l.reduce((x, e) => x + (e.isAllDay ? 1 : 2) * n * 1.21 + 1, 0);
  // La letra se achica solo si el día está cargado
  let letra = [13, 12, 11].find(n => usa(lista, n) <= libre);
  let resto = 0;
  if (!letra) {
    letra = 11;
    const total = lista.length;
    if (p === HOY) lista = lista.filter(e => e.isAllDay || e.endDate > ahora);   // primero salen los que ya terminaron
    if (usa(lista, letra) > libre) {
      while (lista.length > 1 && usa(lista, letra) + 13 > libre) lista.pop();
      resto = total - lista.length;
    }
  }
  for (const e of lista) {
    if (!e.isAllDay) linea(col, hora(e.startDate), Font.boldSystemFont(letra), p.hora);
    linea(col, corto(e.title), Font.systemFont(letra), p.texto);
    col.addSpacer(1);
  }
  if (resto) linea(col, "+" + resto + " más", Font.semiboldSystemFont(10), p.hora);
  col.addSpacer();
}

function semana(w, titulo, ini, eventos, base, ancho, alto, reloj) {
  const cab = w.addStack();
  cab.size = new Size(ancho * 5 + 8, reloj ? 22 : 18);
  cab.centerAlignContent();
  cab.url = "calshow://";
  const a = cab.addText(titulo);
  cab.addSpacer();
  if (reloj) {
    // Hora en vivo: cronómetro que cuenta desde la medianoche
    const caja = cab.addStack();
    caja.size = new Size(86, 22);
    caja.backgroundColor = C("#2E5395");
    caja.cornerRadius = 7;
    caja.centerAlignContent();
    const r = caja.addDate(hoy);
    r.applyTimerStyle();
    r.centerAlignText();
    r.font = Font.heavySystemFont(17);
    r.textColor = C("#FFFFFF");
    r.lineLimit = 1;
    r.minimumScaleFactor = 0.7;
    cab.addSpacer();
  } else {
    // Hora de la última actualización del widget
    const act = cab.addText("act. " + hora(ahora));
    act.font = Font.systemFont(11);
    act.textColor = C("#6B778A");
    act.lineLimit = 1;
    act.minimumScaleFactor = 0.8;
    cab.addSpacer();
  }
  const b = cab.addText(mes(ini));
  for (const t of [a, b]) {
    t.font = Font.semiboldSystemFont(13);
    t.textColor = C(base.titulo);
    t.lineLimit = 1;
    t.minimumScaleFactor = 0.8;
  }
  w.addSpacer(3);
  const fila = w.addStack();
  fila.spacing = 2;
  for (let i = 0; i < 5; i++) columna(fila, masDias(ini, i), i, eventos, base, ancho, alto);
}

async function crear() {
  const w = new ListWidget();
  w.backgroundColor = C("#FFFFFF");
  w.url = ABRIR;
  w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 60000, masDias(hoy, 1).getTime() + 2000));

  let eventos;
  try {
    const cals = (await Calendar.forEvents()).filter(c => !OMITIR.includes(c.title));
    eventos = (await CalendarEvent.between(lunes, masDias(lunes, 12), cals))
      .filter(e => !OMITIR_EVENTOS.includes(e.title));
  } catch (e) {
    const t = w.addText("Sin acceso al calendario. Actívalo en Ajustes > Apps > Scriptable > Calendarios.");
    t.font = Font.systemFont(15);
    t.textColor = C("#1F3864");
    return w;
  }

  // Tamaño del widget grande según la pantalla
  const pantalla = Math.min(Device.screenSize().width, Device.screenSize().height);
  const W = Math.min(Math.floor(pantalla * 0.86), 364);
  const ancho = Math.floor((W - 20 - 8) / 5);
  const alto = Math.floor((W + 14 - 20 - 42 - 10) / 2);
  w.setPadding(10, 10, 10, 10);
  semana(w, "Esta semana", lunes, eventos, FUERTE, ancho, alto, true);
  w.addSpacer(10);
  semana(w, "Próxima semana", masDias(lunes, 7), eventos, TENUE, ancho, alto, false);
  return w;
}

// Pantalla bloqueada: las tres próximas citas con hora
async function resumen(familia) {
  const w = new ListWidget();
  w.url = ABRIR;
  let citas = [];
  try {
    const cals = (await Calendar.forEvents()).filter(c => !OMITIR.includes(c.title));
    const eventos = await CalendarEvent.between(hoy, masDias(hoy, 14), cals);
    for (let i = 0; i < 14; i++) {
      const dia = masDias(hoy, i);
      const nombre = i === 0 ? "Hoy" : i === 1 ? "Mañ" : ["Dom", ...DIAS, "Sáb"][dia.getDay()] + " " + dia.getDate();
      for (const e of delDia(eventos, dia)) {
        if (!e.isAllDay && e.endDate > ahora) citas.push({ texto: nombre + " " + hora(e.startDate) + " " + corto(e.title), fin: e.endDate });
      }
    }
  } catch (e) {
    citas = [{ texto: "Sin acceso al calendario" }];
  }
  const cuantas = familia === "accessoryRectangular" ? 3 : 1;
  if (!citas.length) citas = [{ texto: "Sin citas próximas" }];
  citas.slice(0, cuantas).forEach((c, i) => {
    const t = w.addText(c.texto);
    t.font = i === 0 ? Font.boldSystemFont(15) : Font.systemFont(14);
    t.lineLimit = cuantas === 1 ? 3 : 1;
    t.minimumScaleFactor = 0.7;
  });
  const fin = citas[0].fin ? citas[0].fin.getTime() + 1000 : Infinity;
  w.refreshAfterDate = new Date(Math.min(Date.now() + 15 * 60000, fin, masDias(hoy, 1).getTime() + 2000));
  return w;
}

const familia = config.widgetFamily || (config.runsInAccessoryWidget ? "accessoryRectangular" : "");
const widget = familia.startsWith("accessory") ? await resumen(familia) : await crear();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
