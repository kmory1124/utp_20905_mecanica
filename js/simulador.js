"use strict";

const porId = (id) => document.getElementById(id);
const campos = ["masa", "altura", "velocidad", "aceleracion"].map(porId);
const subir = porId("subir");
const pausar = porId("pausar");
const selectorRitmo = porId("ritmo");
const botonExportar = porId("exportar-excel");
const estadoExportacion = porId("estado-exportacion");
const estado = porId("estado");
const aviso = porId("validacion");
const visor = document.querySelector(".visor");
const formato = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 4 });
const n = (valor) => {
  if (valor !== 0 && Math.abs(valor) < 0.00005) return valor.toExponential(2).replace(".", ",");
  return formato.formatToParts(valor).map(({ type, value }) => {
    if (type === "group") return "\u202f";
    if (type === "decimal") return ",";
    return value;
  }).join("");
};
const { gravedad, calcular, recorridoIzaje } = FisicaIzaje;

let datos;
// Caída libre desactivada; conservar para reactivar: let modo = null;
let fase = "reposo";
let transcurrido = 0;
let origen = 0;
let cuadro = 0;
let ritmo = 1;
let exportando = false;

function ponerTarjetas(panel, filas) {
  panel.replaceChildren(...filas.map(([nombre, formula, sustitucion, resultado, explicacion]) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "panel tarjeta";
    for (const [tag, clase, texto] of [
      ["h3", "", nombre], ["p", "ecuacion", formula], ["p", "sustitucion", sustitucion],
      ["p", "resultado", resultado], ["p", "explicacion", explicacion]
    ]) {
      if (!texto) continue;
      const elemento = document.createElement(tag);
      elemento.className = clase;
      if (clase === "ecuacion") {
        texto.split(/(_[a-zá]+)/g).forEach((parte) => {
          if (parte.startsWith("_")) {
            const subindice = document.createElement("sub");
            subindice.textContent = parte.slice(1);
            elemento.append(subindice);
          } else {
            elemento.append(parte);
          }
        });
      } else {
        elemento.textContent = texto;
      }
      tarjeta.append(elemento);
    }
    return tarjeta;
  }));
}

function mostrarCalculos() {
  const { masa, valores } = datos;
  const { altura, tiempo } = valores;
  const m = n(masa);
  const t = n(tiempo);
  const g = n(gravedad);
  const h = n(altura);
  const trabajo = n(valores.trabajo);
  const faseA = valores.fases[0];
  const faseC = valores.fases[1];
  const faseD = valores.fases[2];
  const descomposicion = valores.fases.map(({ tension, distancia }) =>
    `(${n(tension)} N × ${n(distancia)} m)`).join(" + ");
  ponerTarjetas(porId("formulas"), [
    ["Peso", "W = m × g", `${m} kg × ${g} m/s²`, `${n(valores.peso)} N`, "Fuerza gravitatoria sobre la carga, dirigida hacia abajo."],
    ["Tiempo total", "t = t_a + t_c + t_d", `${n(faseA.duracion)} s + ${n(faseC.duracion)} s + ${n(faseD.duracion)} s`, `${t} s`, "Suma de los tiempos de aceleración, velocidad constante y desaceleración."],
    ["Energía potencial ganada", "ΔEₚ = m × g × h", `${m} kg × ${g} m/s² × ${h} m`, `${n(valores.energia)} J`, "Aumento de energía potencial gravitatoria respecto al suelo."],
    ["Trabajo sobre la carga", "W_m = Σ (T_i × d_i)", descomposicion, `${trabajo} J`, "Suma del trabajo del cable sobre la carga en las tres fases. El peso propio del cable se excluye de este cálculo."],
    ["Potencia mecánica media", "P_media = W_m / t", `${trabajo} J ÷ ${t} s`, `${n(Math.round(valores.potencia * 10) / 10)} W`, "Potencia mecánica media sobre la carga en el recorrido completo."]
  ]);

  const cuerpo = porId("filas-fases");
  cuerpo.replaceChildren(...valores.fases.map((tramo) => {
    const fila = document.createElement("tr");
    const operacion = tramo.aceleracion === 0 ? "" :
      ` ${tramo.aceleracion < 0 ? "−" : "+"} ${n(Math.abs(tramo.aceleracion))}`;
    [
      tramo.nombre, `${n(tramo.duracion)} s`, `${n(tramo.distancia)} m`,
      `${m} × (${g}${operacion}) = ${n(tramo.tension)} N`
    ].forEach((contenido, indice) => {
      const celda = document.createElement(indice === 0 ? "th" : "td");
      if (indice === 0) celda.scope = "row";
      celda.textContent = contenido;
      fila.append(celda);
    });
    return fila;
  }));
  porId("velocidad-crucero").textContent = `${n(valores.velocidad)} m/s`;
}

// Presentación de fórmulas por sección. Las operaciones se calculan en formulas.js.
function mostrarMemoria({ masa, valores: x }) {
  const r = FisicaIzaje.referencia;
  const [inicio, uniforme] = x.fases;
  const m = n(masa);
  const h = n(x.altura);
  const g = n(gravedad);
  const a = n(x.aceleracion);
  const v = n(x.velocidad);
  const t = n(x.tiempo);
  const d = n(inicio.distancia);
  const rho = n(r.densidad);
  const cable = n(x.masaCable);
  const w = n(x.trabajo);
  const wc = n(x.trabajoCable);
  const ts = n(x.tensionMaxima);
  const eta = n(r.rendimiento);
  const mostrar = (id, filas) => ponerTarjetas(porId("memoria-" + id), filas);
  const aproximar = (valor, decimales) => n(Number(valor.toFixed(decimales)));

  mostrar("cinematica", [
    ["Distancia de cada rampa", "d_a = v² / (2 × a)", `${v}² ÷ (2 × ${a})`, `${d} m`],
    ["Tiempo de cada rampa", "t_a = v / a", `${v} ÷ ${a}`, `${n(inicio.duracion)} s`],
    ["Tiempo a velocidad constante", "t_c = (h − 2 × d_a) / v", `(${h} − 2 × ${d}) ÷ ${v}`, `${n(uniforme.duracion)} s`]
  ]);

  mostrar("tensiones", [
    ["Masa del cable colgado", "m_c = ρ × h", `${rho} kg/m × ${h} m`, `${cable} kg`],
    ["Tensión máxima del extremo superior", "T_máx = (m + ρ × h)(g + a)", `(${m} + ${cable}) × (${g} + ${a})`, `${aproximar(x.tensionMaxima, 1)} N`, "Incluye el peso del tramo de cable colgado."]
  ]);

  mostrar("energia", [
    ["Trabajo para elevar el cable", "W_c = ρ × g × h² / 2", `${h}² = ${n(x.altura ** 2)}. Sustitución: ${rho} × ${g} × ${n(x.altura ** 2)} ÷ 2.`, `${aproximar(x.trabajoCable, 1)} J`],
    ["Trabajo adicional por el cable", "Porcentaje = (W_c / W_m) × 100", `(${wc} ÷ ${w}) × 100`, `${aproximar(x.porcentajeCable, 1)} %`],
    ["Trabajo total de elevación", "W_total = W_m + W_c", `${w} J + ${wc} J`, `${aproximar(x.trabajoTotal, 1)} J`],
    ["Energía cinética del tramo uniforme", "E_c = m × v² / 2", `${m} × ${v}² ÷ 2`, `${n(x.energiaCinetica)} J`]
  ]);

  mostrar("potencia", [
    ...x.fases.map(({ nombre, tension }, i) => [
      `Potencia en el gancho · ${nombre}`, "P = T × v", `${n(tension)} N × ${v} m/s`,
      `${aproximar(x.potenciasFase[i], 1)} W`, "Valor de referencia de la fase evaluado a la velocidad del tramo uniforme."
    ]),
    ["Potencia mecánica máxima de referencia", "P_máx = T_máx × v", `${ts} N × ${v} m/s`, `${aproximar(x.potenciaMaxima, 1)} W`],
    ["Potencia eléctrica máxima de referencia", "P_e = P_máx / η", `${n(x.potenciaMaxima)} W ÷ ${eta}`, `${aproximar(x.potenciaElectrica, 1)} W`],
    ["Energía eléctrica consumida", "E_e = W_total / η", `${n(x.trabajoTotal)} J ÷ ${eta}`, `${aproximar(x.consumo, 0)} J · ${n(x.consumo / 3600000)} kWh`]
  ]);

  const area = "13,824 × 10⁻⁶";
  const modulo = "80 × 10⁹";
  mostrar("resistencia", x.resistencia.flatMap((fila) => {
    const { nombre, aceleracion, tension, esfuerzo, deformacion, elongacion, factor } = fila;
    return [
      [`Esfuerzo · ${nombre}`, "σ = T / A", `${n(tension)} ÷ (${area})`, `${aproximar(esfuerzo / 1e6, 1)} MPa`],
      [`Deformación unitaria · ${nombre}`, "ε = σ / E", `${n(esfuerzo)} ÷ (${modulo})`, `${aproximar(deformacion * 1e3, 2)} × 10⁻³`],
      [`Elongación · ${nombre}`, "ΔL = (mh + ρh²/2)(g + a) / (AE)", `(${m} × ${h} + ${rho} × ${h}² ÷ 2) × (${g} + ${n(aceleracion)}) ÷ [(${area}) × (${modulo})]`, `${aproximar(elongacion * 100, 2)} cm`],
      [`Factor de seguridad · ${nombre}`, "FS = F_r / T", `${n(r.rotura)} N ÷ ${n(tension)} N`, aproximar(factor, 2), `Mínimo adoptado en el informe: ${n(r.minimoFS)}.`]
    ];
  }));

  mostrar("equipo", [
    ["Tensión por ramal", "T_r = T_a / (n × sen β)", `${n(inicio.tension)} ÷ (${r.ramales} × sen ${r.angulo}°)`, `${aproximar(x.tensionRamal, 1)} N`],
    ["Rotura mínima requerida por ramal", "F_r = FS_mín × T_r", `${r.minimoFS} × ${n(x.tensionRamal)} N`, `${aproximar(x.roturaRamal / 1000, 2)} kN`],
    ["Reacción transmitida por el cable", "R = T_máx", `T_máx = ${ts} N`, `${aproximar(x.reaccionCable, 1)} N hacia abajo`, "El informe añade el peso del winche al evaluar la carga completa del anclaje."],
    ["Winche", "P_e = P_máx / η", `${n(x.potenciaMaxima)} W ÷ ${eta}`, `${aproximar(x.potenciaElectrica, 1)} W · ${t} s de servicio`, "Para el caso base, el informe recomienda un winche de 750 W de servicio continuo."]
  ]);

  const [masaU, pesoU, energiaU, potenciaU] = x.incertidumbres;
  const k = r.cobertura;
  mostrar("incertidumbre", [
    ["Incertidumbre de la masa", "u_m = resolución / √12", `${n(r.resolucionMasa)} ÷ √12`, `u = ${aproximar(masaU.estandar, 2)} kg · U = ${aproximar(masaU.expandida, 2)} kg`],
    ["Incertidumbre de altura y tiempo", "u_h = resolución / √12 · u_t = límite / √3", `${n(r.resolucionAltura)} ÷ √12 y ${n(r.limiteTiempo)} ÷ √3`, `uₕ = ${x.uh.toFixed(6).replace(".", ",")} m · uₜ = ${n(x.ut)} s`],
    ["Incertidumbre del peso", "u(W) = g × u_m", `${g} × ${n(x.um)}. Para U, multiplica por ${k}.`, `u = ${aproximar(pesoU.estandar, 2)} N · U = ${aproximar(pesoU.expandida, 1)} N`],
    ["Incertidumbre de la energía", "u(E_p) = ΔE_p × √[(u_m/m)² + (u_h/h)²]", `${n(x.energia)} × √[((${n(r.resolucionMasa)} ÷ √12) ÷ ${m})² + ((${n(r.resolucionAltura)} ÷ √12) ÷ ${h})²]`, `u = ${aproximar(energiaU.estandar, 0)} J`],
    ["Margen de energía y porcentaje", "U = k × u(E_p) · Porcentaje = (U / ΔE_p) × 100", `${k} × ${n(energiaU.estandar)} J. Después, (${n(energiaU.expandida)} ÷ ${n(x.energia)}) × 100.`, `${n(x.energia)} ± ${aproximar(energiaU.expandida, 0)} J · ${aproximar(x.porcentajeIncertidumbre, 2)} %`],
    ["Incertidumbre de la potencia media", "u(P) = P × √[(u_m/m)² + (u_h/h)² + (u_t/t)²]", `${n(x.potencia)} × √[((${n(r.resolucionMasa)} ÷ √12) ÷ ${m})² + ((${n(r.resolucionAltura)} ÷ √12) ÷ ${h})² + ((${n(r.limiteTiempo)} ÷ √3) ÷ ${t})²]. Para U, multiplica por ${k}.`, `u = ${aproximar(potenciaU.estandar, 2)} W · U = ${aproximar(potenciaU.expandida, 2)} W`],
    ["Ejemplo de arranque más fuerte", "T = m(g + 1) · Aumento = [(T − W) / W] × 100", `${m} × (${g} + 1). Después, [(${n(x.tensionEjemplo)} − ${n(x.peso)}) ÷ ${n(x.peso)}] × 100.`, `${n(x.tensionEjemplo)} N · +${aproximar(x.aumentoTension, 1)} %`, "Comparación del informe con a = 1 m/s²."]
  ]);
}

/*
Caída libre desactivada; conservar por si se necesita reactivar:
function mostrarCaida() {
  ponerTarjetas(porId("formulas-caida"), [
    ["Altura durante la caída", "y(t) = y₀ + v₀ × t − g × t² / 2", `${n(altura)} m − (${n(gravedad)} m/s² × t²) / 2`, "De 45 m a 0 m", "La carga parte del reposo. Aquí t es el tiempo desde la liberación. La animación se detiene al llegar al suelo."],
    ["Duración de la caída ideal", "t_caída = √(2 × h / g)", `√(2 × ${n(altura)} m ÷ ${n(gravedad)} m/s²)`, `${n(duracionCaida)} s`, "Se obtiene al igualar la altura a cero. En este modelo el tiempo de caída es independiente de la masa."]
  ]);
}
*/

function dibujar(posicion) {
  visor.style.setProperty("--avance", datos ? posicion / datos.valores.altura : 0);
  porId("altura-actual").textContent = `${n(posicion)} m`;
  porId("tiempo-actual").textContent = `${n(transcurrido)} s`;
  porId("carga").textContent = datos ? `${n(datos.masa)} kg` : "—";
}

function actualizarControles() {
  const ocupado = fase === "movimiento" || fase === "pausa";
  subir.disabled = !datos || !datos.seguro || ocupado;
  // Caída libre desactivada; conservar para reactivar: caer.disabled = !datos || ocupado;
  pausar.disabled = !ocupado;
  selectorRitmo.disabled = fase === "movimiento";
  botonExportar.disabled = !datos || exportando;
  pausar.textContent = fase === "pausa" ? "Reanudar" : "Pausar";
}

function reiniciar() {
  cancelAnimationFrame(cuadro);
  fase = "reposo";
  // Caída libre desactivada; conservar para reactivar: modo = null;
  transcurrido = 0;
  porId("fase-actual").textContent = "—";
  // Caída libre desactivada; conservar para reactivar:
  // visor.classList.remove("modo-caida");
  // porId("formulas-caida").hidden = true;
  estado.textContent = "En espera";
  dibujar(0);
  actualizarControles();
}

function leerParametros() {
  const [masa, altura, velocidad, aceleracion] = campos.map((campo) => campo.valueAsNumber);
  const validos = campos.every((campo) => campo.validity.valid && Number.isFinite(campo.valueAsNumber));
  campos.forEach((campo) => campo.setAttribute("aria-invalid", String(!campo.validity.valid)));
  const valores = validos ? calcular(masa, altura, velocidad, aceleracion) : null;
  const factorSeguridadMaximo = valores?.resistencia.find(({ nombre }) => nombre === "Máxima").factor;
  const seguro = valores !== null && factorSeguridadMaximo >= FisicaIzaje.referencia.minimoFS;
  datos = valores ? { masa, valores, seguro } : null;
  reiniciar();
  aviso.classList.toggle("peligro", !datos || !seguro);
  porId("memoria").hidden = !datos;
  porId("nivel-destino").textContent = altura === 45 ? "PISO 15" : "DESTINO";
  porId("altura-destino").textContent = `${n(altura)} m`;
  if (!datos) {
    aviso.textContent = !validos
      ? "Ingresa valores positivos y una aceleración menor que la gravedad (9,81 m/s²)."
      : "La altura no alcanza para completar las rampas de aceleración y desaceleración.";
    for (const id of ["formulas", "filas-fases"]) porId(id).replaceChildren();
    porId("velocidad-crucero").textContent = "—";
    porId("resultado-fases").hidden = true;
    return;
  }
  if (!seguro) {
    aviso.textContent = `Factor de seguridad insuficiente (${n(factorSeguridadMaximo)}; mínimo ${n(FisicaIzaje.referencia.minimoFS)}). Izaje bloqueado.`;
  } else {
    aviso.textContent = `Parámetros válidos. Factor de seguridad del cable: ${n(factorSeguridadMaximo)} (mínimo ${n(FisicaIzaje.referencia.minimoFS)}).`;
  }
  porId("resultado-fases").hidden = false;
  mostrarCalculos();
  mostrarMemoria(datos);
}

/*
Versión anterior de avanzar con caída libre, conservada para reactivarla:
function avanzar(ahora) {
  if (fase !== "movimiento") return;
  const esCaida = modo === "caida";
  const duracion = esCaida ? duracionCaida : datos.tiempo;
  transcurrido = Math.min(Math.max(0, (ahora - origen) / 1000), duracion);
  dibujar(esCaida ? alturaCaida(transcurrido) : alturaIzaje(transcurrido, duracion));
  if (transcurrido < duracion) {
    cuadro = requestAnimationFrame(avanzar);
    return;
  }
  fase = "terminado";
  estado.textContent = esCaida ? "Fin de la caída · suelo" : "Izaje completado · piso 15";
  actualizarControles();
}
*/

function avanzar(ahora) {
  if (fase !== "movimiento") return;
  const duracion = datos.valores.tiempo;
  transcurrido = Math.min(Math.max(0, (ahora - origen) / 1000 * ritmo), duracion);
  const { posicion, tramo } = recorridoIzaje(transcurrido, datos.valores);
  dibujar(posicion);
  porId("fase-actual").textContent = transcurrido === duracion ? "Finalizado" : tramo.nombre;
  if (transcurrido < duracion) {
    cuadro = requestAnimationFrame(avanzar);
    return;
  }
  fase = "terminado";
  estado.textContent = `Izaje completado · ${porId("nivel-destino").textContent.toLowerCase()}`;
  actualizarControles();
}

/*
Versión anterior de continuar e iniciar con caída libre, conservada para reactivarla:
function continuar() {
  fase = "movimiento";
  origen = performance.now() - transcurrido * 1000;
  estado.textContent = modo === "caida" ? "Caída hipotética" : "Carga en ascenso";
  cuadro = requestAnimationFrame(avanzar);
  actualizarControles();
}

function iniciar(escenario) {
  const esCaida = escenario === "caida";
  if (esCaida ? caer.disabled : subir.disabled) return;
  reiniciar();
  modo = escenario;
  visor.classList.toggle("modo-caida", esCaida);
  porId("formulas-caida").hidden = !esCaida;
  dibujar(esCaida ? altura : 0);
  continuar();
}
*/

function continuar() {
  fase = "movimiento";
  ritmo = Number(selectorRitmo.value);
  origen = performance.now() - transcurrido / ritmo * 1000;
  estado.textContent = "Carga en ascenso";
  cuadro = requestAnimationFrame(avanzar);
  actualizarControles();
}

function iniciar() {
  if (subir.disabled) return;
  reiniciar();
  porId("fase-actual").textContent = "Aceleración";
  continuar();
}

async function exportarResultados() {
  if (!datos || exportando) return;
  exportando = true;
  estadoExportacion.hidden = false;
  estadoExportacion.classList.remove("peligro");
  estadoExportacion.textContent = "Preparando el archivo Excel…";
  actualizarControles();
  try {
    await ExportadorExcel.descargar(datos);
    estadoExportacion.textContent = "Reporte descargado: reporte-izaje-grupo-2.xlsx";
  } catch (error) {
    console.error("No se pudo exportar el reporte de izaje.", error);
    estadoExportacion.classList.add("peligro");
    const detalle = error instanceof Error ? error.message : String(error);
    estadoExportacion.textContent = `No se pudo crear el Excel. ${detalle}`;
  } finally {
    exportando = false;
    actualizarControles();
  }
}

campos.forEach((campo) => campo.addEventListener("input", leerParametros));
subir.addEventListener("click", iniciar);
botonExportar.addEventListener("click", exportarResultados);
// Caída libre desactivada; conservar para reactivar: caer.addEventListener("click", () => iniciar("caida"));
porId("reiniciar").addEventListener("click", reiniciar);
pausar.addEventListener("click", () => {
  if (fase === "pausa") {
    continuar();
  } else if (fase === "movimiento") {
    cancelAnimationFrame(cuadro);
    fase = "pausa";
    estado.textContent = "Izaje pausado";
    actualizarControles();
  }
});
// Caída libre desactivada; conservar para reactivar: mostrarCaida();
leerParametros();
