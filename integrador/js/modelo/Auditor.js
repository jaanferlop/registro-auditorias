import { ErrorValidacion } from "./ErrorValidacion.js";
import { Usuario } from "./Usuario.js";

// auditor responsable de la orden; la sede es el lugar donde se hace la auditoría
export class Auditor extends Usuario {
  #destino;

  constructor(nombre, correo, destino, autorizaTratamiento) {
    // se validan todos los datos juntos para mostrar todos los errores a la vez
    const errores = [
      ...Usuario.erroresContacto(nombre, correo),
      ...Auditor.#erroresDestino(destino),
    ];
    if (autorizaTratamiento !== true) {
      errores.push("Debes autorizar el tratamiento de tus datos personales (Ley 1581 de 2012)");
    }
    if (errores.length > 0) throw new ErrorValidacion(errores);

    super(nombre, correo);
    this.#destino = Object.freeze({
      nombre: String(destino.nombre).trim(),
      lat: Number(destino.lat),
      lon: Number(destino.lon),
    });
  }

  static #erroresDestino(destino) {
    if (!destino || String(destino.nombre ?? "").trim() === "") {
      return ["Elige la ciudad o ubicación de la auditoría"];
    }
    // null y "" se convierten en 0 con Number(), por eso se descartan antes
    const numero = (valor) => (valor === null || valor === "" || valor === undefined ? NaN : Number(valor));
    const lat = numero(destino.lat);
    const lon = numero(destino.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return ["Las coordenadas de la sede no son válidas"];
    }
    return [];
  }

  get destino() {
    return this.#destino;
  }

  describir() {
    return `Auditor ${this.nombre} · ${this.correo} · sede: ${this.#destino.nombre}`;
  }
}
