// una línea del plan: un área y las horas que se van a auditar
export class ItemPlan {
  #area;
  #horas;

  constructor(area, horas) {
    this.#area = area;
    this.#horas = horas;
  }

  get area() {
    return this.#area;
  }

  get horas() {
    return this.#horas;
  }

  get subtotal() {
    return this.#horas * this.#area.tarifaHora;
  }

  // solo lo usa PlanAuditoria, que es quien reserva las horas en el área
  cambiarHoras(horas) {
    this.#horas = horas;
  }
}
