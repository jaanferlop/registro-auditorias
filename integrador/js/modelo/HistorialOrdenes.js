import { OrdenAuditoria } from "./OrdenAuditoria.js";

// guarda y recupera las órdenes en localStorage
export class HistorialOrdenes {
  static #CLAVE = "auditorias.ordenes";

  // devuelve false si el navegador no deja guardar (modo privado, cuota llena)
  guardar(orden) {
    const lista = this.#leerCrudo();
    lista.push(orden.toJSON());
    try {
      localStorage.setItem(HistorialOrdenes.#CLAVE, JSON.stringify(lista));
      return true;
    } catch (error) {
      return false;
    }
  }

  // reconstruye cada orden con el método estático; las que estén dañadas se omiten
  listar() {
    return this.#leerCrudo().flatMap((objeto) => {
      try {
        return [OrdenAuditoria.desdeJSON(objeto)];
      } catch (error) {
        return [];
      }
    });
  }

  borrar() {
    try {
      localStorage.removeItem(HistorialOrdenes.#CLAVE);
    } catch (error) {
      // si no se puede borrar, no hay nada más que hacer
    }
  }

  #leerCrudo() {
    try {
      const texto = localStorage.getItem(HistorialOrdenes.#CLAVE);
      const datos = texto ? JSON.parse(texto) : [];
      return Array.isArray(datos) ? datos : [];
    } catch (error) {
      return [];
    }
  }
}
