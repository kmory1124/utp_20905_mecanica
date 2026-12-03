"use strict";

const ExportadorExcel = (() => {
  const colores = {
    oscuro: "21163B",
    acento: "5734BC",
    fondo: "F4F3FA",
    borde: "DFDBEA",
    tinta: "211B36",
    muted: "5D5672",
    blanco: "FFFFFF",
    lima: "DEF48D",
    seguro: "EAF4D7",
    peligro: "FDE8EB"
  };
  const bordeInferior = {
    bottom: { style: "thin", color: { argb: `FF${colores.borde}` } }
  };
  let cargaExcelJS;

  function cargarExcelJS() {
    if (window.ExcelJS) return Promise.resolve();
    if (!cargaExcelJS) {
      cargaExcelJS = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "vendor/exceljs.min.js";
        script.onload = resolve;
        script.onerror = () => {
          cargaExcelJS = null;
          reject(new Error("No se pudo cargar la biblioteca local para crear el Excel."));
        };
        document.head.append(script);
      });
    }
    return cargaExcelJS;
  }

  function estiloRelleno(color) {
    return { type: "pattern", pattern: "solid", fgColor: { argb: `FF${color}` } };
  }

  function aplicarBarra(sheet, fila, titulo, ultimaColumna) {
    sheet.mergeCells(fila, 1, fila, ultimaColumna);
    const celda = sheet.getCell(fila, 1);
    celda.value = titulo;
    celda.fill = estiloRelleno(colores.acento);
    celda.font = { name: "Aptos", size: 12, bold: true, color: { argb: `FF${colores.blanco}` } };
    celda.alignment = { vertical: "middle" };
    sheet.getRow(fila).height = 25;
  }

  function aplicarCabeceraCompacta(sheet, titulo, ultimaColumna, fecha) {
    sheet.mergeCells(1, 1, 1, ultimaColumna);
    sheet.mergeCells(2, 1, 2, ultimaColumna);
    sheet.mergeCells(3, 1, 3, ultimaColumna);
    const [marca, nombre, momento] = [sheet.getCell(1, 1), sheet.getCell(2, 1), sheet.getCell(3, 1)];
    marca.value = "UTP  ·  Grupo 2  ·  Sección 20905";
    nombre.value = titulo;
    momento.value = `Reporte académico · ${fecha}`;
    for (const fila of [1, 2, 3]) {
      sheet.getRow(fila).eachCell({ includeEmpty: true }, (celda) => {
        celda.fill = estiloRelleno(colores.oscuro);
      });
    }
    marca.font = { name: "Aptos", size: 11, bold: true, color: { argb: `FF${colores.lima}` } };
    nombre.font = { name: "Aptos Display", size: 20, bold: true, color: { argb: `FF${colores.blanco}` } };
    momento.font = { name: "Aptos", size: 10, color: { argb: "FFD3C7E8" } };
    for (const celda of [marca, nombre, momento]) celda.alignment = { vertical: "middle" };
    sheet.getRow(1).height = 23;
    sheet.getRow(2).height = 33;
    sheet.getRow(3).height = 22;
    sheet.views = [{ showGridLines: false, state: "frozen", ySplit: 4 }];
    sheet.headerFooter.oddFooter = "&CUTP · Grupo 2 · Sección 20905";
  }

  function estilizarEncabezados(row) {
    row.height = 30;
    row.eachCell((celda) => {
      celda.fill = estiloRelleno(colores.oscuro);
      celda.font = { name: "Aptos", bold: true, color: { argb: `FF${colores.blanco}` } };
      celda.alignment = { vertical: "middle", wrapText: true };
      celda.border = bordeInferior;
    });
  }

  function estiloTabla(row, indice) {
    row.height = 30;
    row.eachCell((celda) => {
      celda.fill = estiloRelleno(indice % 2 === 0 ? colores.fondo : colores.blanco);
      celda.font = { name: "Aptos", size: 10, color: { argb: `FF${colores.tinta}` } };
      celda.alignment = { vertical: "middle", wrapText: true };
      celda.border = bordeInferior;
    });
  }

  function agregarResumen(libro, datos, logoBase64, fecha) {
    const sheet = libro.addWorksheet("Resumen", { properties: { tabColor: colores.acento } });
    sheet.columns = [
      { width: 25 }, { width: 16 }, { width: 12 }, { width: 3 },
      { width: 25 }, { width: 16 }, { width: 12 }, { width: 3 }
    ];
    sheet.views = [{ showGridLines: false }];
    for (const fila of [1, 2, 3]) {
      sheet.getRow(fila).eachCell({ includeEmpty: true }, (celda) => {
        celda.fill = estiloRelleno(colores.oscuro);
      });
      for (let columna = 1; columna <= 8; columna++) {
        sheet.getCell(fila, columna).fill = estiloRelleno(colores.oscuro);
      }
    }
    sheet.mergeCells("C1:H1");
    sheet.mergeCells("C2:H2");
    sheet.mergeCells("C3:H3");
    const titulo = sheet.getCell("C1");
    titulo.value = "Simulador de izaje";
    titulo.font = { name: "Aptos Display", size: 22, bold: true, color: { argb: `FF${colores.blanco}` } };
    const grupo = sheet.getCell("C2");
    grupo.value = "Grupo 2  ·  Sección 20905";
    grupo.font = { name: "Aptos", size: 13, bold: true, color: { argb: `FF${colores.lima}` } };
    const subtitulo = sheet.getCell("C3");
    subtitulo.value = `Universidad Tecnológica del Perú · Exportado: ${fecha}`;
    subtitulo.font = { name: "Aptos", size: 10, color: { argb: "FFD3C7E8" } };
    for (const celda of [titulo, grupo, subtitulo]) celda.alignment = { vertical: "middle" };
    sheet.getRow(1).height = 34;
    sheet.getRow(2).height = 27;
    sheet.getRow(3).height = 23;
    const imagenId = libro.addImage({ base64: logoBase64, extension: "png" });
    sheet.addImage(imagenId, { tl: { col: 0.2, row: 0.35 }, ext: { width: 184, height: 40 } });

    aplicarBarra(sheet, 5, "Parámetros del izaje", 8);
    const [masa, altura, velocidad, aceleracion] = [
      datos.masa, datos.valores.altura, datos.valores.velocidad, datos.valores.aceleracion
    ];
    const parametros = [
      ["Masa de la carga", masa, "kg", "Altura de subida", altura, "m"],
      ["Velocidad de subida", velocidad, "m/s", "Aceleración", aceleracion, "m/s²"]
    ];
    parametros.forEach((valores, indice) => {
      const row = sheet.getRow(6 + indice);
      row.values = valores;
      row.height = 26;
      [1, 4].forEach((columna) => {
        const label = row.getCell(columna);
        label.font = { name: "Aptos", bold: true, color: { argb: `FF${colores.tinta}` } };
        label.fill = estiloRelleno(colores.fondo);
      });
      [2, 5].forEach((columna) => {
        row.getCell(columna).numFmt = "#,##0.###";
        row.getCell(columna).font = { name: "Aptos", bold: true, color: { argb: `FF${colores.acento}` } };
      });
      row.eachCell((celda) => {
        celda.alignment = { vertical: "middle", wrapText: true };
        celda.border = bordeInferior;
      });
    });

    aplicarBarra(sheet, 9, "Resultados principales", 8);
    const metricas = [
      { from: "A10", to: "B10", value: "A11", end: "B11", label: "Tiempo total", numero: datos.valores.tiempo, formato: '#,##0.00 "s"', nota: "Duración calculada del recorrido." },
      { from: "C10", to: "D10", value: "C11", end: "D11", label: "Energía potencial", numero: datos.valores.energia, formato: '#,##0.00 "J"', nota: "Ganancia de energía de la carga." },
      { from: "E10", to: "F10", value: "E11", end: "F11", label: "Potencia media", numero: datos.valores.potencia, formato: '#,##0.00 "W"', nota: "Trabajo sobre la carga / tiempo." },
      { from: "G10", to: "H10", value: "G11", end: "H11", label: "Factor de seguridad", numero: datos.valores.resistencia.find(({ nombre }) => nombre === "Máxima").factor, formato: "0.00", nota: `Mínimo de referencia: ${FisicaIzaje.referencia.minimoFS}.` }
    ];
    for (const metrica of metricas) {
      sheet.mergeCells(`${metrica.from}:${metrica.to}`);
      sheet.mergeCells(`${metrica.value}:${metrica.end}`);
      const label = sheet.getCell(metrica.from);
      label.value = metrica.label;
      label.fill = estiloRelleno(colores.fondo);
      label.font = { name: "Aptos", size: 10, bold: true, color: { argb: `FF${colores.muted}` } };
      label.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
      const valor = sheet.getCell(metrica.value);
      valor.value = metrica.numero;
      valor.numFmt = metrica.formato;
      valor.font = { name: "Aptos Display", size: 16, bold: true, color: { argb: `FF${colores.oscuro}` } };
      valor.alignment = { horizontal: "center", vertical: "middle" };
      sheet.mergeCells(`${metrica.from[0]}13:${metrica.to[0]}13`);
      const nota = sheet.getCell(`${metrica.from[0]}13`);
      nota.value = metrica.nota;
      nota.font = { name: "Aptos", size: 9, color: { argb: `FF${colores.muted}` } };
      nota.alignment = { horizontal: "center", vertical: "top", wrapText: true };
    }
    sheet.getRow(10).height = 28;
    sheet.getRow(11).height = 34;
    sheet.getRow(13).height = 32;
    sheet.mergeCells("A12:H12");
    const estado = sheet.getCell("A12");
    const cumple = datos.seguro;
    estado.value = cumple
      ? `Factor de seguridad aprobado por el criterio del modelo: cumple el mínimo de ${FisicaIzaje.referencia.minimoFS}.`
      : `Factor de seguridad por debajo del mínimo de referencia (${FisicaIzaje.referencia.minimoFS}): el izaje queda bloqueado.`;
    estado.fill = estiloRelleno(cumple ? colores.seguro : colores.peligro);
    estado.font = { name: "Aptos", bold: true, color: { argb: `FF${cumple ? "38551A" : "8E1734"}` } };
    estado.alignment = { vertical: "middle", wrapText: true };
    sheet.getRow(12).height = 30;
    sheet.mergeCells("A14:H15");
    const nota = sheet.getCell("A14");
    nota.value = "Alcance del modelo educativo: las verificaciones son teóricas y usan los parámetros de referencia del informe. Los resultados no constituyen una certificación de seguridad.";
    nota.fill = estiloRelleno(colores.fondo);
    nota.font = { name: "Aptos", size: 10, italic: true, color: { argb: `FF${colores.muted}` } };
    nota.alignment = { vertical: "middle", wrapText: true };
    sheet.getRow(14).height = 27;
    sheet.getRow(15).height = 24;
  }

  function agregarFases(libro, datos, fecha) {
    const sheet = libro.addWorksheet("Fases", { properties: { tabColor: "91B54B" } });
    sheet.columns = [
      { width: 31 }, { width: 20 }, { width: 20 }, { width: 24 }, { width: 23 }
    ];
    aplicarCabeceraCompacta(sheet, "Resultados por fase", 5, fecha);
    const encabezado = sheet.addRow(["Fase", "Duración (s)", "Distancia (m)", "Aceleración (m/s²)", "Tensión (N)"]);
    estilizarEncabezados(encabezado);
    datos.valores.fases.forEach((fase, indice) => {
      const row = sheet.addRow([fase.nombre, fase.duracion, fase.distancia, fase.aceleracion, fase.tension]);
      estiloTabla(row, indice);
      row.getCell(2).numFmt = "#,##0.000";
      row.getCell(3).numFmt = "#,##0.000";
      row.getCell(4).numFmt = "#,##0.000";
      row.getCell(5).numFmt = "#,##0.00";
    });
    sheet.autoFilter = { from: "A4", to: "E7" };
    sheet.mergeCells("A9:E10");
    const nota = sheet.getCell("A9");
    nota.value = "La tensión por fase se calcula sobre la carga con T = m(g + a); la aceleración es negativa durante la desaceleración. La verificación del cable también incluye la masa del cable colgado.";
    nota.fill = estiloRelleno(colores.fondo);
    nota.font = { name: "Aptos", size: 10, italic: true, color: { argb: `FF${colores.muted}` } };
    nota.alignment = { vertical: "middle", wrapText: true };
    sheet.getRow(9).height = 30;
    sheet.getRow(10).height = 24;
  }

  function leerMemoriaDeCalculo() {
    return Array.from(document.querySelectorAll("#memoria details")).map((detalle) => ({
      seccion: detalle.querySelector("summary").textContent.trim(),
      tarjetas: Array.from(detalle.querySelectorAll(".tarjeta")).map((tarjeta) => [
        tarjeta.querySelector("h3")?.textContent.trim() || "",
        tarjeta.querySelector(".ecuacion")?.textContent.trim() || "",
        tarjeta.querySelector(".sustitucion")?.textContent.trim() || "",
        tarjeta.querySelector(".resultado")?.textContent.trim() || "",
        tarjeta.querySelector(".explicacion")?.textContent.trim() || ""
      ]),
      nota: detalle.querySelector(":scope > p")?.textContent.trim() || ""
    }));
  }

  function agregarMemoria(libro, detalles, fecha) {
    const sheet = libro.addWorksheet("Memoria de cálculo", { properties: { tabColor: "B9A7E8" } });
    sheet.columns = [
      { width: 28 }, { width: 37 }, { width: 39 }, { width: 62 }, { width: 36 }, { width: 50 }
    ];
    aplicarCabeceraCompacta(sheet, "Memoria de cálculo", 6, fecha);
    const encabezado = sheet.addRow(["Sección", "Cálculo", "Fórmula", "Sustitución", "Resultado", "Observaciones"]);
    estilizarEncabezados(encabezado);
    let indice = 0;
    for (const detalle of detalles) {
      const tarjetas = detalle.tarjetas;
      if (tarjetas.length === 0 && !detalle.nota) continue;
      const filaGrupo = sheet.addRow([detalle.seccion]);
      sheet.mergeCells(filaGrupo.number, 1, filaGrupo.number, 6);
      const grupo = sheet.getCell(filaGrupo.number, 1);
      grupo.fill = estiloRelleno(colores.acento);
      grupo.font = { name: "Aptos", bold: true, color: { argb: `FF${colores.blanco}` } };
      grupo.alignment = { vertical: "middle" };
      filaGrupo.height = 23;
      if (detalle.nota) {
        const nota = sheet.addRow([detalle.seccion, "Nota", "", "", detalle.nota, ""]);
        estiloTabla(nota, indice++);
        nota.height = 45;
      }
      for (const [nombre, formula, sustitucion, resultado, explicacion] of tarjetas) {
        const row = sheet.addRow([detalle.seccion, nombre, formula, sustitucion, resultado, explicacion]);
        estiloTabla(row, indice++);
        const lineas = Math.max(
          Math.ceil(formula.length / 39),
          Math.ceil(sustitucion.length / 62),
          Math.ceil(resultado.length / 36),
          Math.ceil(explicacion.length / 50),
          1
        );
        row.height = Math.min(96, 17 * lineas + 8);
        row.getCell(5).font = { name: "Aptos", size: 10, bold: true, color: { argb: `FF${colores.acento}` } };
      }
    }
  }

  async function obtenerLogoBase64() {
    const imagen = document.querySelector(".marca .logo img");
    if (!imagen) throw new Error("No se encontró el logo de UTP en la página.");
    if (!imagen.complete) {
      await new Promise((resolve, reject) => {
        imagen.addEventListener("load", resolve, { once: true });
        imagen.addEventListener("error", () => reject(new Error("No se pudo cargar el logo de UTP.")), { once: true });
      });
    }
    if (imagen.naturalWidth === 0) throw new Error("El archivo del logo de UTP no contiene una imagen válida.");
    const canvas = document.createElement("canvas");
    canvas.width = imagen.naturalWidth;
    canvas.height = imagen.naturalHeight;
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("El navegador no pudo preparar el logo para Excel.");
    contexto.drawImage(imagen, 0, 0);
    return canvas.toDataURL("image/png").split(",")[1];
  }

  async function descargar(datos) {
    const fechaActual = new Date();
    const fecha = fechaActual.toLocaleString("es-PE");
    const detalles = leerMemoriaDeCalculo();
    const logoBase64 = await obtenerLogoBase64();
    await cargarExcelJS();
    if (!window.ExcelJS) throw new Error("La biblioteca local de Excel no quedó disponible.");
    const libro = new window.ExcelJS.Workbook();
    libro.creator = "Grupo 2 · UTP";
    libro.company = "Universidad Tecnológica del Perú";
    libro.subject = "Reporte del simulador de izaje";
    libro.title = "Reporte de izaje · Grupo 2";
    libro.created = fechaActual;
    libro.modified = fechaActual;
    agregarResumen(libro, datos, logoBase64, fecha);
    agregarFases(libro, datos, fecha);
    agregarMemoria(libro, detalles, fecha);

    const contenido = await libro.xlsx.writeBuffer();
    const archivo = new Blob([contenido], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "reporte-izaje-grupo-2.xlsx";
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { descargar };
})();
