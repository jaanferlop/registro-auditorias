import { ItemPlan } from "./ItemPlan.js";

// plan de auditoría: se compone de ítems (área + horas) y respeta las horas disponibles
export class PlanAuditoria {
  #items = new Map();

  // reserva las horas en el área; si no alcanzan, el área lanza RangeError y el plan no cambia
  agregar(area, horas) {
    area.reservar(horas);
    const item = this.#items.get(area.codigo);
    if (item) {
      item.cambiarHoras(item.horas + horas);
    } else {
      this.#items.set(area.codigo, new ItemPlan(area, horas));
    }
  }

  // quita horas del área; sin el segundo dato quita el área completa
  quitar(codigo, horas) {
    const item = this.#items.get(codigo);
    if (!item) throw new Error("El área no está en el plan");

    const aQuitar = horas === undefined ? item.horas : horas;
    if (!Number.isInteger(aQuitar) || aQuitar <= 0 || aQuitar > item.horas) {
      throw new RangeError("La cantidad de horas a quitar no es válida");
    }
    item.area.liberar(aQuitar);
    if (aQuitar === item.horas) {
      this.#items.delete(codigo);
    } else {
      item.cambiarHoras(item.horas - aQuitar);
    }
  }

  // deja el área con exactamente esas horas (0 la quita)
  establecer(codigo, horas) {
    const item = this.#items.get(codigo);
    if (!item) throw new Error("El área no está en el plan");
    if (!Number.isInteger(horas) || horas < 0) {
      throw new RangeError("Las horas deben ser un número entero mayor o igual a 0");
    }

    const diferencia = horas - item.horas;
    if (diferencia > 0) {
      this.agregar(item.area, diferencia);
    } else if (diferencia < 0) {
      this.quitar(codigo, -diferencia);
    }
  }

  get items() {
    return [...this.#items.values()];
  }

  get vacio() {
    return this.#items.size === 0;
  }

  get subtotal() {
    return this.items.reduce((suma, item) => suma + item.subtotal, 0);
  }

  // cancela el plan y devuelve todas las horas a sus áreas
  cancelar() {
    for (const item of this.items) item.area.liberar(item.horas);
    this.#items.clear();
  }

  // después de pagar: el plan queda vacío pero las horas siguen consumidas
  vaciar() {
    this.#items.clear();
  }
}
