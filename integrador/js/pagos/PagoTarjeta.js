import { MedioPago } from "./MedioPago.js";

export class PagoTarjeta extends MedioPago {
  static #TASA_COMISION = 0.029;

  #titular;
  #numero;
  #vencimiento;
  #cvv;
  #ultimos4;

  static get etiqueta() {
    return "Tarjeta";
  }

  static get CAMPOS() {
    return [
      { nombre: "titular", etiqueta: "Titular de la tarjeta", tipo: "text" },
      { nombre: "numero", etiqueta: "Número de tarjeta", tipo: "text", modo: "numeric", ayuda: "4111 1111 1111 1111" },
      { nombre: "vencimiento", etiqueta: "Vencimiento (MM/AA)", tipo: "text", ayuda: "08/28" },
      { nombre: "cvv", etiqueta: "CVV", tipo: "password", modo: "numeric" },
    ];
  }

  constructor({ titular, numero, vencimiento, cvv } = {}) {
    super();
    this.#titular = String(titular ?? "").trim();
    this.#numero = String(numero ?? "").replace(/[\s-]/g, "");
    this.#vencimiento = String(vencimiento ?? "").trim();
    this.#cvv = String(cvv ?? "").trim();
    this.#ultimos4 = this.#numero.slice(-4);
  }

  validar() {
    const errores = [];
    if (this.#titular.length < 3) errores.push("El titular debe tener al menos 3 caracteres");
    if (!/^\d{13,19}$/.test(this.#numero) || !this.#cumpleLuhn(this.#numero)) {
      errores.push("El número de tarjeta no es válido");
    }
    if (!this.#vigente()) errores.push("La tarjeta está vencida o el vencimiento no tiene formato MM/AA");
    if (!/^\d{3,4}$/.test(this.#cvv)) errores.push("El CVV debe tener 3 o 4 dígitos");
    return errores;
  }

  // algoritmo de Luhn: detecta números de tarjeta mal digitados
  #cumpleLuhn(digitos) {
    let suma = 0;
    let duplicar = false;
    for (let i = digitos.length - 1; i >= 0; i--) {
      let digito = Number(digitos[i]);
      if (duplicar) {
        digito *= 2;
        if (digito > 9) digito -= 9;
      }
      suma += digito;
      duplicar = !duplicar;
    }
    return suma % 10 === 0;
  }

  // la tarjeta vale hasta el último día del mes de vencimiento
  #vigente() {
    const partes = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(this.#vencimiento);
    if (!partes) return false;
    const primerDiaMesSiguiente = new Date(2000 + Number(partes[2]), Number(partes[1]), 1);
    return primerDiaMesSiguiente > new Date();
  }

  calcularComision(monto) {
    return Math.round(monto * PagoTarjeta.#TASA_COMISION);
  }

  get detalle() {
    return `Tarjeta terminada en ${this.#ultimos4}`;
  }

  // el número, el CVV y el vencimiento nunca se guardan ni se envían
  descartarDatosSensibles() {
    this.#titular = "";
    this.#numero = "";
    this.#vencimiento = "";
    this.#cvv = "";
  }
}
