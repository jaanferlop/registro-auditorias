// Geolocation API del navegador: pide permiso al usuario y solo funciona en HTTPS o localhost
export class ServicioUbicacion {
  actual() {
    return new Promise((resolver, rechazar) => {
      if (!("geolocation" in navigator)) {
        rechazar(new Error("el navegador no soporta geolocalización"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (posicion) => resolver({ lat: posicion.coords.latitude, lon: posicion.coords.longitude }),
        (error) => rechazar(new Error(error.message || "no se pudo obtener la ubicación")),
        { timeout: 10000 }
      );
    });
  }
}
