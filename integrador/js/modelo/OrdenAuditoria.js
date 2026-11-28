import { ErrorValidacion } from "./ErrorValidacion.js";
import { Identificador } from "./Identificador.js";

const ESTADOS = ["PENDIENTE", "PAGADA"];
const MONEDAS = ["COP", "USD", "EUR"];

// registro de la compra: guarda lo que se cobró y la tasa de cambio usada
export class OrdenAuditoria {
  #id;
  #fecha;
  #estado;
  #auditor;
  #items;
  #viaticos;
  #moneda;
  #tasa;
  #fuenteTasa;
  #pago;

  // recibe un objeto simple; sirve tanto para una orden nueva como para reconstruir una guardada
  constructor(datos) {
    const errores = OrdenAuditoria.#errores(datos);
    if (errores.length > 0) throw new ErrorValidacion(errores);

    this.#id = datos.id;
    this.#fecha = datos.fecha;
    this.#estado = datos.estado;
    this.#auditor = Object.freeze({
      nombre: datos.auditor.nombre,
      correo: datos.auditor.correo,
      destino: Object.freeze({ ...datos.auditor.destino }),
    });
    this.#items = Object.freeze(
      datos.items.map((item) =>
        Object.freeze({
          codigo: item.codigo,
          nombre: item.nombre,
          horas: item.horas,
          tarifaHora: item.tarifaHora,
        })
      )
    );
    this.#viaticos = Number(datos.viaticos);
    this.#moneda = datos.moneda;
    this.#tasa = Number(datos.tasa);
    this.#fuenteTasa = String(datos.fuenteTasa ?? "");
    this.#pago = datos.pago ? Object.freeze({ ...datos.pago }) : null;
  }

  static #errores(datos) {
    if (!datos || typeof datos !== "object") return ["Los datos de la orden no son válidos"];

    const errores = [];
    if (!datos.id) errores.push("La orden necesita un identificador");
    if (Number.isNaN(Date.parse(datos.fecha))) errores.push("La fecha de la orden no es válida");
    if (!ESTADOS.includes(datos.estado)) errores.push("El estado de la orden no es válido");
    if (!datos.auditor?.nombre || !datos.auditor?.correo) errores.push("La orden necesita los datos del auditor");
    if (!Array.isArray(datos.items) || datos.items.length === 0) {
      errores.push("La orden necesita al menos un área");
    } else if (datos.items.some((i) => !Number.isInteger(i.horas) || i.horas <= 0 || !(Number(i.tarifaHora) > 0))) {
      errores.push("Las áreas de la orden tienen horas o tarifas no válidas");
    }
    if (!(Number(datos.viaticos) >= 0)) errores.push("Los viáticos no son válidos");
    if (!MONEDAS.includes(datos.moneda)) errores.push("La moneda debe ser COP, USD o EUR");
    if (!(Number(datos.tasa) > 0)) errores.push("La tasa de cambio no es válida");
    if (datos.estado === "PAGADA" && !datos.pago) errores.push("Una orden pagada necesita los datos del pago");
    return errores;
  }

  // arma una orden nueva a partir del auditor y del plan; queda pendiente de pago
  static crear({ auditor, plan, viaticos, moneda, tasa, fuenteTasa }) {
    if (plan.vacio) throw new ErrorValidacion(["El plan de auditoría está vacío"]);
    return new OrdenAuditoria({
      id: Identificador.generar("ORD"),
      fecha: new Date().toISOString(),
      estado: "PENDIENTE",
      auditor: { nombre: auditor.nombre, correo: auditor.correo, destino: auditor.destino },
      items: plan.items.map((item) => ({
        codigo: item.area.codigo,
        nombre: item.area.nombre,
        horas: item.horas,
        tarifaHora: item.area.tarifaHora,
      })),
      viaticos,
      moneda,
      tasa,
      fuenteTasa,
      pago: null,
    });
  }

  static desdeJSON(objeto) {
    return new OrdenAuditoria(objeto);
  }

  get id() {
    return this.#id;
  }

  get fecha() {
    return this.#fecha;
  }

  get estado() {
    return this.#estado;
  }

  get auditor() {
    return this.#auditor;
  }

  get items() {
    return this.#items;
  }

  get honorarios() {
    return this.#items.reduce((suma, item) => suma + item.horas * item.tarifaHora, 0);
  }

  get viaticos() {
    return this.#viaticos;
  }

  get comision() {
    return this.#pago ? this.#pago.comision : 0;
  }

  // total en COP: honorarios + viáticos + comisión del medio de pago
  get total() {
    return this.honorarios + this.#viaticos + this.comision;
  }

  get moneda() {
    return this.#moneda;
  }

  get tasa() {
    return this.#tasa;
  }

  get fuenteTasa() {
    return this.#fuenteTasa;
  }

  get totalConvertido() {
    return this.total * this.#tasa;
  }

  get pago() {
    return this.#pago;
  }

  // el medio valida sus datos; si fallan, lanza ErrorValidacion y la orden sigue pendiente
  pagar(medio) {
    if (this.#estado === "PAGADA") throw new Error("La orden ya fue pagada");

    const resultado = medio.procesar(this.honorarios + this.#viaticos);
    this.#pago = Object.freeze({
      medio: resultado.medio,
      detalle: resultado.detalle,
      comision: resultado.comision,
    });
    this.#estado = "PAGADA";
    return resultado;
  }

  // solo se serializan datos simples; los datos de pago completos nunca llegan aquí
  toJSON() {
    return {
      id: this.#id,
      fecha: this.#fecha,
      estado: this.#estado,
      auditor: this.#auditor,
      items: this.#items,
      viaticos: this.#viaticos,
      moneda: this.#moneda,
      tasa: this.#tasa,
      fuenteTasa: this.#fuenteTasa,
      pago: this.#pago,
    };
  }
}
