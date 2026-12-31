// Agenda ING: esta semana y la próxima, de lunes a viernes.
// Lee el calendario del iPhone. No modifica ni envía nada.

const OMITIR = ["Cumpleaños"];   // calendarios que no se muestran
const OMITIR_EVENTOS = ["Feriado Bancario"];

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie"];
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
  "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

const C = h => new Color(h);
const FUERTE = { titulo: "#1F3864", fondo: "#EEF2F9", franja: "#1F3864", dia: "#FFFFFF", hora: "#1F3864", manana: "#1D5FBF", tarde: "#1A7A38" };
const TENUE = { titulo: "#5F7396", fondo: "#F8FAFD", franja: "#DCE4F1", dia: "#465C86", hora: "#465C86", manana: "#3F6BAE", tarde: "#2F7A48" };
const HOY = { titulo: "#1F3864", fondo: "#C9D6EC", franja: "#2E5395", dia: "#FFFFFF", hora: "#1F3864", manana: "#1D5FBF", tarde: "#1A7A38" };

const masDias = (f, n) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);
const dos = n => String(n).padStart(2, "0");
const hora = f => dos(f.getHours()) + ":" + dos(f.getMinutes());

// Al tocar el widget se abre la agenda recién leída
let ABRIR = "scriptable:///run?scriptName=Agenda%20ING";
try { ABRIR = URLScheme.forRunningScript() || ABRIR; } catch (e) {}

// Franja del nombre: azul en la mañana, verde desde las 14:00
const esTarde = e => !e.isAllDay && e.startDate.getHours() >= 14;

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

function linea(padre, texto, fuente, color, fondo) {
  const s = padre.addStack();
  if (fondo) { s.backgroundColor = C(fondo); s.cornerRadius = 4; }
  s.setPadding(0, 3, 0, 1);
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
    if (!e.isAllDay) linea(col, hora(e.startDate), Font.heavySystemFont(letra), p.hora);
    linea(col, corto(e.title), Font.semiboldSystemFont(letra), "#FFFFFF", esTarde(e) ? p.tarde : p.manana);
    col.addSpacer(1);
  }
  if (resto) linea(col, "+" + resto + " más", Font.semiboldSystemFont(10), p.hora);
  col.addSpacer();
}

function semana(w, titulo, ini, eventos, base, ancho, alto, reloj) {
  const cab = w.addStack();
  cab.size = new Size(ancho * 5 + 8, reloj ? 22 : 18);
  cab.centerAlignContent();
  if (!reloj && falla) {
    // Motivo por el que no abrió la agenda a pantalla completa
    const f = cab.addText(falla);
    f.font = Font.boldSystemFont(11);
    f.textColor = C("#B00020");
    f.lineLimit = 1;
    f.minimumScaleFactor = 0.5;
  } else {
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

// Al tocar el widget: agenda a pantalla completa que relee el calendario cada 2 segundos
const limpio = t => String(t).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

async function cuerpo() {
  const ya = new Date();
  const dia0 = masDias(ya, 0);
  const lun = masDias(dia0, -((dia0.getDay() + 6) % 7));
  const cals = (await Calendar.forEvents()).filter(c => !OMITIR.includes(c.title));
  const eventos = (await CalendarEvent.between(lun, masDias(lun, 12), cals))
    .filter(e => !OMITIR_EVENTOS.includes(e.title));
  return [0, 7].map(d => {
    const ini = masDias(lun, d);
    const dias = DIAS.map((nombre, i) => {
      const dia = masDias(ini, i);
      const citas = delDia(eventos, dia)
        .map(e => "<div class='e" + (esTarde(e) ? " t" : "") + "'>" + (e.isAllDay ? "" : "<b>" + hora(e.startDate) + "</b>") + "<i>" + limpio(corto(e.title)) + "</i></div>").join("");
      const clase = dia.getTime() === dia0.getTime() ? "d y" : "d";
      const m = i > 0 && dia.getDate() === 1 ? " " + MESES[dia.getMonth()].slice(0, 3).toLowerCase() : "";
      return "<div class='" + clase + "'><div class=n>" + nombre + " " + dia.getDate() + m + "</div>" + citas + "</div>";
    }).join("");
    return "<section class=" + (d ? "p" : "f") + "><div class=h><span>" + (d ? "Próxima semana" : "Esta semana")
      + "</span><span>" + mes(ini) + "</span></div><div class=g>" + dias + "</div></section>";
  }).join("");
}

const PAGINA = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>
*{box-sizing:border-box}
body{margin:0;background:#fff;color:#1F3864;font:14px -apple-system,Helvetica,Arial,sans-serif;padding:122px 8px 30px}
#t{display:flex;justify-content:center;align-items:center;gap:12px;margin-bottom:14px}
#r{background:#2E5395;color:#fff;font-weight:800;font-size:24px;border-radius:10px;padding:4px 14px;font-variant-numeric:tabular-nums}
#l{color:#5F6B7E;font-size:13px;font-variant-numeric:tabular-nums}
section{margin-bottom:18px}
.v #c{opacity:.25}.v #l{color:#B00020;font-weight:700}
.h{display:flex;justify-content:space-between;font-weight:700;font-size:16px;color:#1F3864;padding:0 4px 6px}
.g{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
.d{background:#EEF2F9;border-radius:10px;overflow:hidden;min-height:29vh;padding-bottom:6px}
.n{background:#1F3864;color:#fff;font-weight:700;font-size:13px;text-align:center;padding:7px 0;margin-bottom:6px;white-space:nowrap}
.e{font-weight:600;padding:0 1px 8px 1px;line-height:1.2;overflow-wrap:anywhere}
.e b{display:block;font-weight:800;padding-left:3px;color:#1F3864;font-size:15px}
.y{background:#C9D6EC}.y .n{background:#2E5395}
.e i{display:block;font-style:normal;color:#fff;background:#1D5FBF;border-radius:5px;padding:2px 3px;margin-top:1px;white-space:nowrap;overflow:hidden}
.t i{background:#1A7A38}.p i{background:#3F6BAE}.p .t i{background:#2F7A48}
.p .h{color:#5F7396}.p .d{background:#F8FAFD}.p .n{background:#DCE4F1;color:#465C86}.p .e b{color:#465C86}
</style><div id=t><span id=r></span><span id=l></span></div><div id=c>CUERPO</div>
<script>
function dos(n){return String(n).padStart(2,"0")}
function reloj(){var f=new Date();return dos(f.getHours())+":"+dos(f.getMinutes())+":"+dos(f.getSeconds())}
function pinta(){document.getElementById("r").textContent=reloj()}
var ultima=Date.now(),pedida=0,puesto=null;
function leido(h){ultima=Date.now();dormida=false;document.body.className="";document.getElementById("l").textContent="leído "+reloj();if(h!==null&&h!==puesto){puesto=h;document.getElementById("c").innerHTML=h;cabe()}}
function cabe(){document.querySelectorAll("i").forEach(function(x){var s=14;x.style.fontSize="14px";while(x.scrollWidth>x.clientWidth&&s>10){s-=.25;x.style.fontSize=s+"px"}})}
function pide(){pedida=Date.now();location.href="agenda://leer"}
var ancho=0,tic=Date.now(),dormida=false;
function vigila(){pinta();if(innerWidth!==ancho){ancho=innerWidth;cabe()}var a=Date.now()-ultima;if(Date.now()-tic>4000)dormida=true;tic=Date.now();if(!dormida)return;
if(a>3500&&document.body.className===""){document.body.className="v";document.getElementById("l").textContent="actualizando…"}
if(a>12000)document.getElementById("l").textContent="cierra y vuelve a tocar";
if(a>3500&&Date.now()-pedida>1500)pide()}
addEventListener("resize",function(){ancho=innerWidth;cabe()});
document.addEventListener("visibilitychange",function(){if(!document.hidden)vigila()});
pinta();leido(null);cabe();setInterval(vigila,400);
</script>`;

let etapa = "";
async function vistaViva() {
  etapa = "1 leer";
  const actual = await cuerpo();
  etapa = "2 crear";
  const pantalla = new WebView();
  etapa = "3 cargar";
  await pantalla.loadHTML(PAGINA.replace("CUERPO", () => actual));
  // Si iOS congela una lectura al salir de la app, a los 4 segundos se descarta y parte otra
  let turno = 0, inicio = 0, leyendo = false;
  async function leer() {
    if (leyendo && Date.now() - inicio < 4000) return;
    const mio = ++turno;
    inicio = Date.now();
    leyendo = true;
    try {
      const nuevo = await cuerpo();
      if (mio !== turno) return;
      pantalla.evaluateJavaScript("leido(" + JSON.stringify(nuevo) + ");0", false).catch(() => {});
    } catch (e) {
    } finally {
      if (mio === turno) leyendo = false;
    }
  }
  // La página también pide lectura por su cuenta al volver a la app
  etapa = "4 enlace";
  pantalla.shouldAllowRequest = req => {
    if (String(req.url).startsWith("agenda:")) { leer(); return false; }
    return true;
  };
  etapa = "5 abrir";
  // No se espera el cierre: el programa termina con la agenda a la vista,
  // para que Scriptable renueve el widget antes de salir y cada toque lea de nuevo
  let error = null;
  pantalla.present(true).catch(e => { error = e; });
  await new Promise(ok => Timer.schedule(1200, false, ok));
  if (error) throw error;
}

let falla = "";
const familia = config.widgetFamily || (config.runsInAccessoryWidget ? "accessoryRectangular" : "");
if (config.runsInWidget) {
  Script.setWidget(familia.startsWith("accessory") ? await resumen(familia) : await crear());
} else {
  try { await vistaViva(); } catch (e) {
    falla = ("Falla " + etapa + ": " + (e && e.message || e)).slice(0, 70);
    await (await crear()).presentLarge();
  }
}
Script.complete();
