// API 2: Open-Meteo (sin clave, uso no comercial)
export class ServicioClima {
  #cache = new Map();

  async actual(lat, lon) {
    const clave = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
    if (this.#cache.has(clave)) return this.#cache.get(clave);

    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,weather_code",
    });

    const respuesta = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    const { current } = await respuesta.json();
    if (!current) throw new Error("Respuesta inválida de la API");

    const clima = {
      temperatura: current.temperature_2m,
      codigo: current.weather_code,
      llueve: current.weather_code >= 51, // códigos WMO de precipitación
    };
    this.#cache.set(clave, clima);
    return clima;
  }
}
