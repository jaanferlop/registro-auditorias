import { ErrorValidacion } from "./ErrorValidacion.js";
import { Identificador } from "./Identificador.js";

// clase abstracta: identidad y datos de contacto validados
export class Usuario {
  #id;
  #nombre;
  #correo;

  constructor(nombre, correo) {
    if (new.target === Usuario) throw new TypeError("Usuario es abstracta");
    const errores = Usuario.erroresContacto(nombre, correo);
    if (errores.length > 0) throw new ErrorValidacion(errores);

    this.#id = Identificador.generar("USR");
    this.#nombre = String(nombre).trim();
    this.#correo = String(correo).trim();
  }

  // las subclases lo usan antes de llamar a super() para juntar todos los errores
  static erroresContacto(nombre, correo) {
    const errores = [];
    if (String(nombre ?? "").trim().length < 3) {
      errores.push("El nombre debe tener al menos 3 caracteres");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(correo ?? "").trim())) {
      errores.push("El correo no tiene un formato válido");
    }
    return errores;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  get correo() {
    return this.#correo;
  }

  describir() {
    throw new Error("Método abstracto");
  }
}
