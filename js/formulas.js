"use strict";

const FisicaIzaje = (() => {
  const gravedad = 9.81;

  // Parámetros de referencia del informe, tablas 4 y 5.
  const referencia = {
    densidad: 0.129, area: 13.824e-6, modulo: 80e9, rotura: 19600,
    rendimiento: 0.50, ramales: 2, angulo: 60, minimoFS: 6,
    resolucionMasa: 0.5, resolucionAltura: 0.01, limiteTiempo: 0.2, cobertura: 2
  };

  function calcular(masa, altura, velocidad, aceleracion) {
    // Cinemática del izaje (§6.6, ec. 5). Rampas simétricas con +a y −a.
    // El tiempo de cada rampa es v/a y su distancia es v²/(2a).
    const rampa = velocidad / aceleracion;
    const distanciaRampa = velocidad ** 2 / (2 * aceleracion);
    const distanciaUniforme = altura - 2 * distanciaRampa;
    if (distanciaUniforme < 0) return null;
    const duracionUniforme = distanciaUniforme / velocidad;
    const tiempo = 2 * rampa + duracionUniforme;
    if (!Number.isFinite(tiempo)) return null;

    // Peso y tensiones (§5.2 y §6.6, ec. 6–7). T = m(g + a) con a firmada.
    const { densidad, area, modulo, rotura, rendimiento, ramales, angulo, minimoFS,
      resolucionMasa, resolucionAltura, limiteTiempo, cobertura } = referencia;
    const peso = masa * gravedad;
    const masaCable = densidad * altura;
    const tensionEstatica = (masa + masaCable) * gravedad;
    const tensionMaxima = (masa + masaCable) * (gravedad + aceleracion);
    const fases = [
      { nombre: "Aceleración", duracion: rampa, distancia: distanciaRampa, aceleracion },
      { nombre: "Velocidad constante", duracion: duracionUniforme, distancia: distanciaUniforme, aceleracion: 0 },
      { nombre: "Desaceleración", duracion: rampa, distancia: distanciaRampa, aceleracion: -aceleracion }
    ].map((fase) => ({ ...fase, tension: masa * (gravedad + fase.aceleracion) }));

    // Trabajo y energía mecánica (§6.6, ec. 8 y tabla 7).
    // El centro de masa de los h metros de cable sube h/2.
    const energia = peso * altura;
    const trabajo = fases.reduce((total, { tension, distancia }) => total + tension * distancia, 0);
    const trabajoCable = densidad * gravedad * altura ** 2 / 2;
    const trabajoTotal = trabajo + trabajoCable;
    const porcentajeCable = trabajoCable / trabajo * 100;
    const energiaCinetica = masa * velocidad ** 2 / 2;

    // Potencia y consumo eléctrico (§6.6, ec. 9 y anexo B, pasos 13–15).
    // El máximo de referencia combina la tensión máxima con la velocidad uniforme,
    // siguiendo el cálculo del informe. No se obtiene buscando un máximo en la animación.
    const potencia = trabajo / tiempo;
    const potenciasFase = fases.map(({ tension }) => tension * velocidad);
    const potenciaMaxima = tensionMaxima * velocidad;
    const potenciaElectrica = potenciaMaxima / rendimiento;
    const consumo = trabajoTotal / rendimiento;

    // Resistencia y deformación del cable (tabla 8 y anexo B, pasos 16–18).
    // Elongación = integral de la tensión del tramo colgado dividida por A × E.
    const resistencia = [0, aceleracion].map((a, indice) => {
      const tension = indice === 0 ? tensionEstatica : tensionMaxima;
      const esfuerzo = tension / area;
      return {
        nombre: indice === 0 ? "Estática" : "Máxima",
        aceleracion: a,
        tension, esfuerzo, deformacion: esfuerzo / modulo,
        elongacion: (masa * altura + densidad * altura ** 2 / 2) * (gravedad + a) / (area * modulo),
        factor: rotura / tension
      };
    });

    // Eslinga, winche y anclaje (tabla 9). Dos ramales efectivos a 60°.
    const tensionRamal = fases[0].tension / (ramales * Math.sin(angulo * Math.PI / 180));
    const roturaRamal = minimoFS * tensionRamal;
    const reaccionCable = tensionMaxima;

    // Incertidumbre y sensibilidad (§6.6, ec. 13, tabla 10 y sección 8).
    // Tipo B para masa y altura: resolución / √12. Cronometraje: límite / √3.
    const um = resolucionMasa / Math.sqrt(12);
    const uh = resolucionAltura / Math.sqrt(12);
    const ut = limiteTiempo / Math.sqrt(3);
    const uPeso = gravedad * um;
    const uEnergia = energia * Math.hypot(um / masa, uh / altura);
    const uPotencia = potencia * Math.hypot(um / masa, uh / altura, ut / tiempo);
    const incertidumbres = [um, uPeso, uEnergia, uPotencia].map((estandar) =>
      ({ estandar, expandida: cobertura * estandar }));
    const porcentajeIncertidumbre = incertidumbres[2].expandida / energia * 100;
    const tensionEjemplo = masa * (gravedad + 1);
    const aumentoTension = (tensionEjemplo - peso) / peso * 100;
    return {
      peso,
      fases,
      aceleracion,
      energia,
      trabajo,
      potencia,
      masaCable, tensionMaxima, trabajoCable, trabajoTotal, porcentajeCable, energiaCinetica,
      potenciasFase, potenciaMaxima, potenciaElectrica, consumo, resistencia,
      tensionRamal, roturaRamal, reaccionCable,
      um, uh, ut, incertidumbres, porcentajeIncertidumbre, tensionEjemplo, aumentoTension,
      velocidad, altura, tiempo
    };
  }

  function recorridoIzaje(transcurrido, { altura, tiempo, fases, velocidad, aceleracion }) {
    const rampa = fases[0].duracion;
    if (transcurrido < rampa) {
      return { posicion: aceleracion * transcurrido ** 2 / 2, tramo: fases[0] };
    }
    const restante = tiempo - transcurrido;
    if (restante <= rampa) {
      return { posicion: altura - aceleracion * restante ** 2 / 2, tramo: fases[2] };
    }
    return { posicion: fases[0].distancia + velocidad * (transcurrido - rampa), tramo: fases[1] };
  }

  /*
  Caída libre desactivada; conservar por si se necesita reactivar:
  const alturaCaidaInicial = 45;
  const duracionCaida = Math.sqrt(2 * alturaCaidaInicial / gravedad);

  function alturaCaida(tiempo) {
    return Math.max(0, alturaCaidaInicial - gravedad * tiempo ** 2 / 2);
  }
  */

  return { gravedad, referencia, calcular, recorridoIzaje };
})();
