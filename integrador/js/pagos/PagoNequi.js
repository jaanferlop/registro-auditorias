import { MedioPago } from "./MedioPago.js";

export class PagoNequi extends MedioPago {
  #celular;
  #ultimos4;

  static get etiqueta() {
    return "Nequi";
  }

  static get CAMPOS() {
    return [
      { nombre: "celular", etiqueta: "Celular registrado en Nequi", tipo: "text", modo: "numeric", ayuda: "3001234567" },
    ];
  }

  constructor({ celular } = {}) {
    super();
    this.#celular = String(celular ?? "").replace(/\s/g, "");
    this.#ultimos4 = this.#celular.slice(-4);
  }

  // celular colombiano: 10 dígitos y empieza por 3
  validar() {
    return /^3\d{9}$/.test(this.#celular) ? [] : ["El celular debe tener 10 dígitos y empezar por 3"];
  }

  calcularComision() {
    return 0;
  }

  get detalle() {
    return `Celular terminado en ${this.#ultimos4}`;
  }

  descartarDatosSensibles() {
    this.#celular = "";
  }
}
