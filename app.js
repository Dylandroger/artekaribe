const WHATSAPP = "529981332960";
const $ = (id) => document.getElementById(id);
const P = window.PRODUCTOS, C = window.CATEGORIAS;
const porId = new Map(P.map((p) => [p.id, p]));
const nombreCat = Object.fromEntries(C.map((c) => [c.id, c.nombre]));
const plano = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const indice = new Map(P.map((p) => [p, plano([p.sku, p.nombre, nombreCat[p.cat], p.nota, ...p.tamanos, ...p.acabados].join(" "))]));
const mini = (src) => src.replace("img/", "img/mini/");
const wa = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;

function crear(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos);
  return e;
}

// Repisa: [id, alto en cm, ¿ocultar en celular?]
const REPISA = [
  ["virgen-resplandor-60-cm", 60],
  ["san-miguel-arcangel-grande-50-cm-chico-25-cm", 50, true],
  ["calendario-mixto-extra-grande-41-cm", 41, true],
  ["buho-grande-33-cm", 33],
  ["caballito-de-mar-mediano-26-cm", 26],
  ["craneo-floreado-grande-16-cm", 16],
  ["catrina-tapatia-15-cm", 15, true],
  ["san-judas-mini-13-cm", 13, true],
  ["leon-con-cria-5-cm", 5],
];
for (const [id, cm, ancho] of REPISA) {
  const p = porId.get(id);
  if (!p) continue;
  const f = p.fotos[0];
  const img = crear("img", { src: f.src, width: f.w, height: f.h, alt: p.nombre });
  img.style.setProperty("--cm", cm);
  const b = crear("button", { type: "button", className: ancho ? "solo-ancho" : "", ariaLabel: `${p.nombre}, ${cm} cm`, onclick: () => abrir(p) }, img, crear("span", {}, `${cm} cm`));
  $("repisa").append(b);
}

// Temas
const PORTADA_CAT = { religiosos: "san-judas-30-cm", "santa-muerte": "santa-muerte-chico-20-cm", catrinas: "catrina-tapatia-15-cm", craneos: "craneo-con-hojas", prehispanico: "calendario-mixto-extra-grande-41-cm", parejas: "pareja-corazon-mediano-17-cm-chico-13-cm", mar: "tortuga-lisa-mediano-17-cm", animales: "jaguar-sobre-tronco-26-cm", bar: "cenicero-esqueleto-cabezon-14-cm" };
let tema = "";
const irCatalogo = () => $("catalogo").scrollIntoView();
function elegirTema(id) {
  tema = id;
  for (const b of $("pestanas").children) b.setAttribute("aria-pressed", b.dataset.tema === id);
}
for (const c of [{ id: "", nombre: "Todos" }, ...C]) {
  const b = crear("button", { type: "button", textContent: c.nombre, onclick: () => {
    elegirTema(c.id); pintar();
    if ($("filtros").getBoundingClientRect().top < 100) irCatalogo();
  } });
  b.dataset.tema = c.id;
  $("pestanas").append(b);
  if (!c.id) continue;
  const suyos = P.filter((p) => p.cat === c.id);
  const p = porId.get(PORTADA_CAT[c.id]) || suyos[0];
  $("lista-temas").append(crear("li", {}, crear("button", { type: "button", onclick: () => { limpiar(); elegirTema(c.id); pintar(); irCatalogo(); } },
    crear("img", { src: p.fotos[0].src, alt: "", loading: "lazy" }), crear("b", {}, c.nombre), crear("small", {}, `${suyos.length} modelos`))));
}

// Acabados
for (const [nombre, foto, texto] of [
  ["Rústico", "rustico", "Tono hueso con relieve oscuro"],
  ["Decorado", "decorado", "Pintado a color"],
  ["Metálico", "metalico", "Tonos bronce y plata"],
  ["Neón", "neon", "Colores muy vivos"],
  ["Negro", "negro", "Liso, de un solo tono"],
]) {
  $("f-acabado").append(new Option(nombre, nombre));
  $("lista-acabados").append(crear("li", {}, crear("button", { type: "button", onclick: () => { limpiar(); $("f-acabado").value = nombre; pintar(); irCatalogo(); } },
    crear("img", { src: `img/acabados/${foto}.webp`, alt: "", loading: "lazy" }), crear("b", {}, nombre), crear("small", {}, texto))));
}

// Catálogo
const foto = (p) => crear("span", { className: p.escena ? "foto escena" : "foto" }, crear("img", { src: mini(p.fotos[0].src), alt: "", loading: "lazy", decoding: "async" }));
function tarjeta(p) {
  const b = crear("button", { type: "button", className: "pieza", onclick: () => abrir(p) }, foto(p), crear("strong", {}, p.nombre));
  for (const d of [p.tamanos.join(", "), p.acabados.join(", ") || p.nota]) if (d) b.append(crear("span", { className: "det" }, d));
  return crear("li", {}, b);
}
function pintar() {
  const palabras = plano($("buscar").value).split(/\s+/).filter(Boolean);
  const acabado = $("f-acabado").value;
  const lista = P.filter((p) => (!tema || p.cat === tema) && (!acabado || p.acabados.includes(acabado)) && palabras.every((w) => indice.get(p).includes(w)));
  $("piezas").replaceChildren(...C.flatMap((c) => {
    const suyos = lista.filter((p) => p.cat === c.id);
    return suyos.length ? [crear("section", { className: "grupo" }, crear("h3", {}, c.nombre), crear("ul", { className: "rejilla" }, ...suyos.map(tarjeta)))] : [];
  }));
  $("conteo").textContent = lista.length === 1 ? "1 modelo" : `${lista.length} modelos`;
  $("vacio").hidden = lista.length > 0;
}
function limpiar() { $("filtros").reset(); elegirTema(""); }
$("limpiar").onclick = () => { limpiar(); pintar(); $("buscar").focus(); };
$("filtros").onsubmit = (e) => e.preventDefault();
$("buscar").oninput = $("f-acabado").onchange = pintar;

// Menú
const enlaces = $("nav-links");
function menu(abierto) { enlaces.classList.toggle("abierto", abierto); $("menu").setAttribute("aria-expanded", abierto); $("menu").textContent = abierto ? "Cerrar" : "Menú"; }
$("menu").onclick = () => menu(!enlaces.classList.contains("abierto"));
enlaces.onclick = () => menu(false);
addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); });
const alBajar = () => $("nav").classList.toggle("abajo", scrollY > 20);
addEventListener("scroll", alBajar, { passive: true });
alBajar();

// Ficha
const ficha = $("ficha");
function mostrar(p) {
  $("ficha-nombre").textContent = p.nombre;
  $("ficha-fotos").replaceChildren(...p.fotos.map((f, i) => crear("img", { src: f.src, width: f.w, height: f.h, alt: i ? `${p.nombre}, foto ${i + 1}` : p.nombre })));
  const filas = [["Tamaños", p.tamanos.join(", ")], ["Acabados", p.acabados.join(", ")], ["Modelos", p.nota], ["Clave", p.sku]].filter((f) => f[1]);
  if (p.tamanos.length === 1) filas[0][0] = "Tamaño";
  $("ficha-dl").replaceChildren(...filas.map(([k, v]) => crear("div", {}, crear("dt", {}, k), crear("dd", {}, v))));
  $("ficha-wa").href = wa(`Hola, me interesa esta pieza del catálogo Artekaribe: ${p.nombre} (${p.sku}). ¿Me dan precio y disponibilidad?`);
  const mismos = P.filter((x) => x.cat === p.cat), k = mismos.indexOf(p);
  $("parecidas").replaceChildren(...[1, 2, 3, 4].map((n) => mismos[(k + n) % mismos.length]).map((x) => crear("li", {}, crear("button", { type: "button", ariaLabel: x.nombre, title: x.nombre, onclick: () => { history.replaceState(history.state, "", `#pieza-${x.id}`); mostrar(x); } }, foto(x)))));
  if (!ficha.open) ficha.showModal();
  ficha.scrollTop = 0;
}
function abrir(p) { history.pushState({ ficha: true }, "", `#pieza-${p.id}`); mostrar(p); }
function segunUrl() {
  const p = location.hash.startsWith("#pieza-") && porId.get(location.hash.slice(7));
  if (p) mostrar(p); else if (ficha.open) ficha.close();
}
ficha.addEventListener("close", () => {
  if (!location.hash.startsWith("#pieza-")) return;
  if (history.state?.ficha) history.back(); else history.replaceState(null, "", location.pathname + location.search);
});
$("cerrar").onclick = () => ficha.close();
addEventListener("popstate", segunUrl);

for (const a of document.querySelectorAll("[data-wa]")) a.href = wa("Hola, vi el catálogo de Artekaribe y quiero información.");
elegirTema("");
pintar();
segunUrl();
