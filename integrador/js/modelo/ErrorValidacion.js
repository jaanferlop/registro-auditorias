// error que lleva la lista de problemas encontrados al validar
export class ErrorValidacion extends Error {
  #errores;

  constructor(errores) {
    super(errores.join(". "));
    this.name = "ErrorValidacion";
    this.#errores = [...errores];
  }

  get errores() {
    return [...this.#errores];
  }
}
