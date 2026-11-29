"use strict";

const FisicaIzaje = (() => {
  const altura = 45;
  const gravedad = 9.81;
  const rampa = 1;

  function calcular(masa, capacidad, tiempo) {
    const peso = masa * gravedad;
    const energia = peso * altura;
    const velocidad = altura / (tiempo - rampa);
    const aceleracion = velocidad / rampa;
    const distanciaRampa = aceleracion * rampa ** 2 / 2;
    const fases = [
      { nombre: "Aceleración", duracion: rampa, distancia: distanciaRampa, aceleracion },
      { nombre: "Velocidad constante", duracion: tiempo - 2 * rampa, distancia: altura - 2 * distanciaRampa, aceleracion: 0 },
      { nombre: "Desaceleración", duracion: rampa, distancia: distanciaRampa, aceleracion: -aceleracion }
    ].map((fase) => ({ ...fase, tension: masa * (gravedad + fase.aceleracion) }));
    const trabajo = fases.reduce((total, { tension, distancia }) => total + tension * distancia, 0);
    return {
      peso,
      fases,
      aceleracion,
      energia,
      trabajo,
      potencia: trabajo / tiempo,
      velocidad,
      sobrecarga: masa > capacidad
    };
  }

  function recorridoIzaje(tiempo, duracion, { fases, velocidad, aceleracion }) {
    if (tiempo < rampa) {
      return { posicion: aceleracion * tiempo ** 2 / 2, tramo: fases[0] };
    }
    const restante = duracion - tiempo;
    if (restante <= rampa) {
      return { posicion: altura - aceleracion * restante ** 2 / 2, tramo: fases[2] };
    }
    return { posicion: fases[0].distancia + velocidad * (tiempo - rampa), tramo: fases[1] };
  }

  /*
  Caída libre desactivada; conservar por si se necesita reactivar:
  const duracionCaida = Math.sqrt(2 * altura / gravedad);

  function alturaCaida(tiempo) {
    return Math.max(0, altura - gravedad * tiempo ** 2 / 2);
  }
  */

  return { altura, gravedad, calcular, recorridoIzaje };
})();
