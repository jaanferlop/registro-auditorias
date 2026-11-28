import { MedioPago } from "./MedioPago.js";

export class PagoPSE extends MedioPago {
  static #BANCOS = ["Bancolombia", "Davivienda", "Banco de Bogotá", "BBVA", "Banco Popular"];
  static #TIPOS_PERSONA = ["natural", "juridica"];
  static #COMISION_FIJA = 1800;

  #banco;
  #tipoPersona;
  #documento;

  static get etiqueta() {
    return "PSE";
  }

  static get CAMPOS() {
    return [
      {
        nombre: "banco",
        etiqueta: "Banco",
        tipo: "select",
        opciones: PagoPSE.#BANCOS.map((banco) => ({ valor: banco, etiqueta: banco })),
      },
      {
        nombre: "tipoPersona",
        etiqueta: "Tipo de persona",
        tipo: "select",
        opciones: [
          { valor: "natural", etiqueta: "Persona natural" },
          { valor: "juridica", etiqueta: "Persona jurídica" },
        ],
      },
      { nombre: "documento", etiqueta: "Documento o NIT (sin puntos)", tipo: "text", modo: "numeric" },
    ];
  }

  constructor({ banco, tipoPersona, documento } = {}) {
    super();
    this.#banco = String(banco ?? "").trim();
    this.#tipoPersona = String(tipoPersona ?? "").trim();
    this.#documento = String(documento ?? "").trim();
  }

  validar() {
    const errores = [];
    if (!PagoPSE.#BANCOS.includes(this.#banco)) errores.push("Elige un banco de la lista");
    if (!PagoPSE.#TIPOS_PERSONA.includes(this.#tipoPersona)) errores.push("Elige el tipo de persona");
    if (!/^\d{5,12}$/.test(this.#documento)) errores.push("El documento debe tener entre 5 y 12 dígitos");
    return errores;
  }

  calcularComision() {
    return PagoPSE.#COMISION_FIJA;
  }

  get detalle() {
    return `Débito desde ${this.#banco}`;
  }

  descartarDatosSensibles() {
    this.#documento = "";
  }
}
