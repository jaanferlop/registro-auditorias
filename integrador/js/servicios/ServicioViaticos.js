// calcula la distancia a la oficina y el costo de desplazamiento (viáticos); no usa red
export class ServicioViaticos {
  static ORIGEN = Object.freeze({ nombre: "Oficina Medellín", lat: 6.2442, lon: -75.5812 });

  // tarifas ilustrativas, en pesos colombianos
  static #RADIO_TIERRA_KM = 6371;
  static #BASE = 40000;
  static #POR_KM = 250;
  static #RECARGO_LLUVIA = 30000;
  static #SIN_VIATICOS_DESDE = 3000000; // honorarios desde los cuales no se cobran viáticos

  // distancia en línea recta (fórmula del haversine)
  distanciaKm(destino, origen = ServicioViaticos.ORIGEN) {
    if (!Number.isFinite(destino?.lat) || !Number.isFinite(destino?.lon)) {
      throw new RangeError("El destino no tiene coordenadas válidas");
    }
    const radianes = (grados) => (grados * Math.PI) / 180;
    const dLat = radianes(destino.lat - origen.lat);
    const dLon = radianes(destino.lon - origen.lon);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(radianes(origen.lat)) * Math.cos(radianes(destino.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * ServicioViaticos.#RADIO_TIERRA_KM * Math.asin(Math.sqrt(a));
  }

  costo(km, llueve, honorarios) {
    if (honorarios >= ServicioViaticos.#SIN_VIATICOS_DESDE) return 0;
    const base = ServicioViaticos.#BASE + Math.round(km) * ServicioViaticos.#POR_KM;
    return llueve ? base + ServicioViaticos.#RECARGO_LLUVIA : base;
  }
}
