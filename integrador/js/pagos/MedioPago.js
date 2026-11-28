import { ErrorValidacion } from "../modelo/ErrorValidacion.js";

// clase abstracta: cada medio valida sus propios datos y calcula su comisión
export class MedioPago {
  constructor() {
    if (new.target === MedioPago) throw new TypeError("MedioPago es abstracta");
  }

  // nombre que se muestra al usuario
  static get etiqueta() {
    throw new Error("Método abstracto");
  }

  // campos del formulario de pago; la interfaz los dibuja sin conocer cada medio
  static get CAMPOS() {
    throw new Error("Método abstracto");
  }

  // devuelve la lista de errores; vacía si los datos son válidos
  validar() {
    throw new Error("Método abstracto");
  }

  calcularComision(monto) {
    throw new Error("Método abstracto");
  }

  // texto seguro para el recibo (nunca datos completos)
  get detalle() {
    throw new Error("Método abstracto");
  }

  // los datos sensibles se descartan en cuanto el pago se procesa
  descartarDatosSensibles() {}

  procesar(monto) {
    const errores = this.validar();
    if (errores.length > 0) throw new ErrorValidacion(errores);

    const comision = this.calcularComision(monto);
    const resultado = {
      medio: this.constructor.etiqueta,
      detalle: this.detalle,
      comision,
      total: monto + comision,
    };
    this.descartarDatosSensibles();
    return resultado;
  }
}
