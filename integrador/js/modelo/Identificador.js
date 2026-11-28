// genera identificadores únicos para usuarios y órdenes
export class Identificador {
  static generar(prefijo = "ID") {
    const unico = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID().replaceAll("-", "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
    return `${prefijo}-${unico}`.toUpperCase();
  }
}
