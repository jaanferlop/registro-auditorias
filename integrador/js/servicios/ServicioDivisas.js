// API 1: ExchangeRate-API (acceso abierto, exige atribución visible)
export class ServicioDivisas {
  static #URL = "https://open.er-api.com/v6/latest/USD";

  // tasas aproximadas con base USD, solo para cuando la API no responde
  static #RESPALDO = Object.freeze({ USD: 1, COP: 4000, EUR: 0.92 });

  #cache = null; // { rates, fecha }

  async #tasas() {
    if (this.#cache) return this.#cache;

    const respuesta = await fetch(ServicioDivisas.#URL, { signal: AbortSignal.timeout(8000) });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const datos = await respuesta.json();
    if (datos.result !== "success") throw new Error("Respuesta inválida de la API");

    this.#cache = { rates: datos.rates, fecha: datos.time_last_update_utc };
    return this.#cache;
  }

  // cuántas unidades de la moneda "a" vale una unidad de la moneda "de"
  async factor(de, a) {
    const { rates, fecha } = await this.#tasas();
    if (!rates[de] || !rates[a]) throw new Error(`Moneda no disponible: ${de} o ${a}`);
    return { valor: rates[a] / rates[de], fecha, fuente: "ExchangeRate-API" };
  }

  static factorRespaldo(de, a) {
    const tasas = ServicioDivisas.#RESPALDO;
    return { valor: tasas[a] / tasas[de], fecha: null, fuente: "tasa de respaldo (aproximada)" };
  }

  async convertir(valor, de = "COP", a = "USD") {
    const { valor: factor } = await this.factor(de, a);
    return valor * factor;
  }
}
