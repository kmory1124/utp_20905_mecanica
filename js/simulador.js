"use strict";

const porId = (id) => document.getElementById(id);
const campos = ["masa", "capacidad", "tiempo"].map(porId);
const subir = porId("subir");
const pausar = porId("pausar");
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
const { altura, gravedad, calcular, recorridoIzaje } = FisicaIzaje;

let datos;
// Caída libre desactivada; conservar para reactivar: let modo = null;
let fase = "reposo";
let transcurrido = 0;
let origen = 0;
let cuadro = 0;
let ritmo = 1;

function ponerTarjetas(panel, filas) {
  panel.replaceChildren(...filas.map(([nombre, formula, sustitucion, resultado, explicacion]) => {
    const tarjeta = document.createElement("article");
    tarjeta.className = "panel tarjeta";
    for (const [tag, clase, texto] of [
      ["h3", "", nombre], ["p", "ecuacion", formula], ["p", "sustitucion", sustitucion],
      ["p", "resultado", resultado], ["p", "explicacion", explicacion]
    ]) {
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
  const { masa, tiempo, valores } = datos;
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
  visor.style.setProperty("--avance", posicion / altura);
  porId("altura-actual").textContent = `${n(posicion)} m`;
  porId("tiempo-actual").textContent = `${n(transcurrido)} s`;
  porId("carga").textContent = datos ? `${n(datos.masa)} kg` : "—";
}

function actualizarControles() {
  const ocupado = fase === "movimiento" || fase === "pausa";
  subir.disabled = !datos || datos.valores.sobrecarga || ocupado;
  porId("ritmo").disabled = ocupado;
  // Caída libre desactivada; conservar para reactivar: caer.disabled = !datos || ocupado;
  pausar.disabled = !ocupado;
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
  const [masa, capacidad, tiempo] = campos.map((campo) => campo.valueAsNumber);
  const validos = campos.every((campo) => campo.validity.valid && Number.isFinite(campo.valueAsNumber));
  campos.forEach((campo) => campo.setAttribute("aria-invalid", String(!campo.validity.valid)));
  datos = validos ? { masa, capacidad, tiempo, valores: calcular(masa, capacidad, tiempo) } : null;
  reiniciar();
  aviso.classList.toggle("peligro", !datos || datos.valores.sobrecarga);
  if (!datos) {
    aviso.textContent = "Ingresa masas entre 0,01 y 1 000 000 kg y un tiempo entre 6 y 3600 s.";
    for (const id of ["formulas", "filas-fases"]) porId(id).replaceChildren();
    porId("velocidad-crucero").textContent = "—";
    porId("resultado-fases").hidden = true;
    return;
  }
  if (datos.valores.sobrecarga) {
    aviso.textContent = "La carga supera la capacidad hipotética. Ascenso bloqueado.";
  } else {
    aviso.textContent = "Ascenso habilitado según la capacidad hipotética configurada.";
  }
  porId("resultado-fases").hidden = false;
  mostrarCalculos();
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
  const duracion = datos.tiempo;
  transcurrido = Math.min(Math.max(0, (ahora - origen) * ritmo / 1000), duracion);
  const { posicion, tramo } = recorridoIzaje(transcurrido, duracion, datos.valores);
  dibujar(posicion);
  porId("fase-actual").textContent = transcurrido === duracion ? "Finalizado" : tramo.nombre;
  if (transcurrido < duracion) {
    cuadro = requestAnimationFrame(avanzar);
    return;
  }
  fase = "terminado";
  estado.textContent = "Izaje completado · piso 15";
  actualizarControles();
}

/*
Versión anterior de continuar e iniciar con caída libre, conservada para reactivarla:
function continuar() {
  fase = "movimiento";
  origen = performance.now() - transcurrido * 1000 / ritmo;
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
  origen = performance.now() - transcurrido * 1000 / ritmo;
  estado.textContent = "Carga en ascenso";
  cuadro = requestAnimationFrame(avanzar);
  actualizarControles();
}

function iniciar() {
  if (subir.disabled) return;
  reiniciar();
  ritmo = Number(porId("ritmo").value);
  porId("fase-actual").textContent = "Aceleración";
  continuar();
}

campos.forEach((campo) => campo.addEventListener("input", leerParametros));
subir.addEventListener("click", iniciar);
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
