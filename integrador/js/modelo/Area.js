const NIVELES_RIESGO = ["bajo", "medio", "alto"];

// área o proceso que se puede auditar; las horas disponibles hacen de "stock"
export class Area {
  #codigo;
  #nombre;
  #riesgo;
  #horasIniciales;
  #horas;
  #tarifaHora;

  constructor(codigo, nombre, riesgo, horas, tarifaHora) {
    const errores = [];
    if (String(codigo ?? "").trim() === "") errores.push("El código del área es obligatorio");
    if (String(nombre ?? "").trim() === "") errores.push("El nombre del área es obligatorio");
    if (!NIVELES_RIESGO.includes(riesgo)) errores.push("El riesgo debe ser bajo, medio o alto");
    if (!Number.isInteger(horas) || horas < 0) errores.push("Las horas deben ser un entero mayor o igual a 0");
    if (!(Number(tarifaHora) > 0)) errores.push("La tarifa por hora debe ser mayor que 0");
    if (errores.length > 0) throw new RangeError(errores.join(". "));

    this.#codigo = String(codigo).trim();
    this.#nombre = String(nombre).trim();
    this.#riesgo = riesgo;
    this.#horasIniciales = horas;
    this.#horas = horas;
    this.#tarifaHora = Number(tarifaHora);
  }

  get codigo() {
    return this.#codigo;
  }

  get nombre() {
    return this.#nombre;
  }

  get riesgo() {
    return this.#riesgo;
  }

  get horasDisponibles() {
    return this.#horas;
  }

  get tarifaHora() {
    return this.#tarifaHora;
  }

  // descuenta horas; no deja pasarse de las disponibles
  reservar(horas) {
    if (!Number.isInteger(horas) || horas <= 0) {
      throw new RangeError("Las horas deben ser un número entero mayor que 0");
    }
    if (horas > this.#horas) {
      throw new RangeError(`Solo hay ${this.#horas} horas disponibles en ${this.#nombre}`);
    }
    this.#horas -= horas;
  }

  // devuelve horas reservadas; nunca supera las horas iniciales
  liberar(horas) {
    if (!Number.isInteger(horas) || horas <= 0) {
      throw new RangeError("Las horas deben ser un número entero mayor que 0");
    }
    this.#horas = Math.min(this.#horas + horas, this.#horasIniciales);
  }

  static desdeJSON(objeto) {
    return new Area(objeto.codigo, objeto.nombre, objeto.riesgo, objeto.horas, objeto.tarifaHora);
  }
}
