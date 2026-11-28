import { Area } from "../modelo/Area.js";
import { Auditor } from "../modelo/Auditor.js";
import { ErrorValidacion } from "../modelo/ErrorValidacion.js";
import { HistorialOrdenes } from "../modelo/HistorialOrdenes.js";
import { OrdenAuditoria } from "../modelo/OrdenAuditoria.js";
import { PlanAuditoria } from "../modelo/PlanAuditoria.js";
import { PagoNequi } from "../pagos/PagoNequi.js";
import { PagoPSE } from "../pagos/PagoPSE.js";
import { PagoTarjeta } from "../pagos/PagoTarjeta.js";
import { ServicioClima } from "../servicios/ServicioClima.js";
import { ServicioDivisas } from "../servicios/ServicioDivisas.js";
import { ServicioUbicacion } from "../servicios/ServicioUbicacion.js";
import { ServicioViaticos } from "../servicios/ServicioViaticos.js";

// controlador: conecta el DOM con el modelo y los servicios; las reglas de negocio viven en las clases
export class AuditoriaUI {
  static #MEDIOS = { tarjeta: PagoTarjeta, pse: PagoPSE, nequi: PagoNequi };

  #plan = new PlanAuditoria();
  #divisas = new ServicioDivisas();
  #clima = new ServicioClima();
  #viaticos = new ServicioViaticos();
  #ubicacion = new ServicioUbicacion();
  #historial = new HistorialOrdenes();

  #areas = [];
  #ciudades = [];
  #auditor = null;
  #destinoGPS = null;
  #cotizacion = null; // { km, llueve, fuente }
  #conversion = { moneda: "COP", tasa: 1, fuente: "sin conversión", fecha: null };

  async iniciar() {
    this.#enlazarEventos();
    this.#pintarCamposPago();
    await this.#cargarDatos();
    this.#pintarCatalogo();
    this.#pintarPlan();
    this.#pintarTotales();
    this.#pintarHistorial();
  }

  // ---------- utilidades de la interfaz ----------

  #el(id) {
    return document.getElementById(id);
  }

  #crear(etiqueta, propiedades = {}, ...hijos) {
    const { dataset, ...resto } = propiedades;
    const elemento = document.createElement(etiqueta);
    Object.assign(elemento, resto);
    if (dataset) Object.assign(elemento.dataset, dataset);
    elemento.append(...hijos);
    return elemento;
  }

  #dinero(valor, moneda = "COP") {
    return new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: moneda,
      maximumFractionDigits: moneda === "COP" ? 0 : 2,
    }).format(valor);
  }

  // los textos se insertan con textContent, nunca con innerHTML, para evitar inyección de HTML
  #avisar(texto, tipo = "info") {
    const aviso = this.#crear("p", { className: `aviso aviso-${tipo}`, textContent: texto });
    this.#el("avisos").append(aviso);
    setTimeout(() => aviso.remove(), tipo === "error" ? 12000 : 7000);
  }

  #reportar(error) {
    const texto = error instanceof ErrorValidacion ? error.errores.join(". ") : error.message;
    this.#avisar(texto, "error");
  }

  // ---------- eventos ----------

  #enlazarEventos() {
    this.#el("formAuditor").addEventListener("submit", (e) => this.#registrarAuditor(e));
    this.#el("btnUbicacion").addEventListener("click", () => this.#usarUbicacion());
    this.#el("catalogo").addEventListener("click", (e) => {
      const boton = e.target.closest("[data-agregar]");
      if (boton) this.#agregarArea(boton);
    });
    this.#el("cuerpoPlan").addEventListener("click", (e) => {
      const boton = e.target.closest("[data-quitar]");
      if (boton) this.#quitarArea(boton.dataset.quitar);
    });
    this.#el("cuerpoPlan").addEventListener("change", (e) => {
      const entrada = e.target.closest("[data-horas]");
      if (entrada) this.#cambiarHoras(entrada.dataset.horas, Number(entrada.value));
    });
    this.#el("btnVaciar").addEventListener("click", () => this.#cancelarPlan());
    this.#el("btnCotizar").addEventListener("click", () => this.#cotizar());
    this.#el("moneda").addEventListener("change", () => this.#cambiarMoneda());
    this.#el("medioPago").addEventListener("change", () => this.#pintarCamposPago());
    this.#el("formPago").addEventListener("submit", (e) => this.#pagar(e));
    this.#el("btnBorrarHistorial").addEventListener("click", () => this.#borrarHistorial());
    this.#el("listaHistorial").addEventListener("click", (e) => {
      const boton = e.target.closest("[data-orden]");
      if (boton) this.#verOrden(boton.dataset.orden);
    });
  }

  // ---------- carga de datos ----------

  async #cargarDatos() {
    try {
      const [resAreas, resCiudades] = await Promise.all([
        fetch("data/areas.json"),
        fetch("data/ciudades.json"),
      ]);
      if (!resAreas.ok || !resCiudades.ok) throw new Error("no se encontraron los archivos JSON");

      this.#areas = (await resAreas.json()).map((objeto) => Area.desdeJSON(objeto));
      this.#ciudades = await resCiudades.json();
      this.#pintarCiudades();
    } catch (error) {
      this.#avisar(
        `No se pudo cargar el catálogo (${error.message}). Abre la app desde el servidor (npm start), no con doble clic.`,
        "error"
      );
    }
  }

  // ---------- 1. auditor ----------

  #pintarCiudades() {
    const selector = this.#el("ciudad");
    for (const ciudad of this.#ciudades) {
      selector.append(this.#crear("option", { value: ciudad.nombre, textContent: ciudad.nombre }));
    }
  }

  #registrarAuditor(evento) {
    evento.preventDefault();
    try {
      const datos = new FormData(this.#el("formAuditor"));
      const destino = this.#leerDestino(datos.get("ciudad"));
      this.#auditor = new Auditor(datos.get("nombre"), datos.get("correo"), destino, datos.get("autorizo") === "on");
      this.#cotizacion = null; // la cotización depende de la sede
      this.#el("resumenAuditor").textContent = this.#auditor.describir();
      this.#avisar("Auditor registrado.", "ok");
    } catch (error) {
      this.#reportar(error);
    }
    this.#pintarTotales();
  }

  #leerDestino(clave) {
    if (clave === "gps") return this.#destinoGPS;
    return this.#ciudades.find((ciudad) => ciudad.nombre === clave) ?? null;
  }

  async #usarUbicacion() {
    const boton = this.#el("btnUbicacion");
    boton.disabled = true;
    try {
      const { lat, lon } = await this.#ubicacion.actual();
      this.#destinoGPS = { nombre: "Mi ubicación actual", lat, lon };

      const selector = this.#el("ciudad");
      if (!selector.querySelector('option[value="gps"]')) {
        selector.append(this.#crear("option", { value: "gps", textContent: "Mi ubicación actual" }));
      }
      selector.value = "gps";
      this.#avisar("Ubicación obtenida. Registra al auditor para usarla.", "ok");
    } catch (error) {
      this.#avisar(`No se pudo obtener la ubicación (${error.message}). Elige una ciudad de la lista.`, "aviso");
    } finally {
      boton.disabled = false;
    }
  }

  // ---------- 2. catálogo ----------

  #pintarCatalogo() {
    const contenedor = this.#el("catalogo");
    contenedor.replaceChildren();

    for (const area of this.#areas) {
      const agotada = area.horasDisponibles === 0;
      const entrada = this.#crear("input", {
        id: `horas-${area.codigo}`,
        type: "number",
        min: "1",
        max: String(area.horasDisponibles),
        value: "1",
        disabled: agotada,
      });
      contenedor.append(
        this.#crear(
          "article",
          { className: "tarjeta" },
          this.#crear("h3", { textContent: area.nombre }),
          this.#crear("span", { className: `riesgo riesgo-${area.riesgo}`, textContent: `Riesgo ${area.riesgo}` }),
          this.#crear("p", { textContent: `Tarifa: ${this.#dinero(area.tarifaHora)} por hora` }),
          this.#crear("p", { textContent: `Horas disponibles: ${area.horasDisponibles}` }),
          this.#crear("label", { htmlFor: entrada.id, textContent: "Horas a agregar" }),
          entrada,
          this.#crear("button", {
            type: "button",
            textContent: agotada ? "Sin horas" : "Agregar al plan",
            disabled: agotada,
            dataset: { agregar: area.codigo },
          })
        )
      );
    }
  }

  // ---------- 3. plan ----------

  #agregarArea(boton) {
    const area = this.#areas.find((a) => a.codigo === boton.dataset.agregar);
    const horas = Number(boton.closest("article").querySelector("input").value);
    try {
      this.#plan.agregar(area, horas);
    } catch (error) {
      this.#reportar(error);
    }
    this.#refrescarPlan();
  }

  #quitarArea(codigo) {
    try {
      this.#plan.quitar(codigo);
    } catch (error) {
      this.#reportar(error);
    }
    this.#refrescarPlan();
  }

  #cambiarHoras(codigo, horas) {
    try {
      this.#plan.establecer(codigo, horas);
    } catch (error) {
      this.#reportar(error);
    }
    this.#refrescarPlan();
  }

  #cancelarPlan() {
    this.#plan.cancelar();
    this.#refrescarPlan();
  }

  #refrescarPlan() {
    this.#pintarCatalogo();
    this.#pintarPlan();
    this.#pintarTotales();
  }

  #pintarPlan() {
    const cuerpo = this.#el("cuerpoPlan");
    cuerpo.replaceChildren();

    for (const item of this.#plan.items) {
      const codigo = item.area.codigo;
      const entrada = this.#crear("input", {
        type: "number",
        min: "0",
        value: String(item.horas),
        dataset: { horas: codigo },
      });
      entrada.setAttribute("aria-label", `Horas de ${item.area.nombre}`);
      cuerpo.append(
        this.#crear(
          "tr",
          {},
          this.#crear("td", { textContent: item.area.nombre }),
          this.#crear("td", {}, entrada),
          this.#crear("td", { className: "num", textContent: this.#dinero(item.subtotal) }),
          this.#crear(
            "td",
            {},
            this.#crear("button", {
              type: "button",
              className: "secundario",
              textContent: "Quitar",
              dataset: { quitar: codigo },
            })
          )
        )
      );
    }
    this.#el("planVacio").hidden = !this.#plan.vacio;
  }

  // ---------- 4. cotización y conversión ----------

  async #cotizar() {
    const boton = this.#el("btnCotizar");
    boton.disabled = true;
    try {
      if (!this.#auditor) throw new ErrorValidacion(["Primero registra al auditor"]);
      const destino = this.#auditor.destino;

      // degradación elegante: si el clima falla, la cotización continúa con tiempo seco
      let llueve = false;
      let fuente = "valor por defecto (tiempo seco)";
      try {
        const clima = await this.#clima.actual(destino.lat, destino.lon);
        llueve = clima.llueve;
        fuente = `Open-Meteo (${clima.temperatura} °C${clima.llueve ? ", lluvia" : ""})`;
      } catch (error) {
        this.#avisar(`Clima no disponible (${error.message}); se asume tiempo seco.`, "aviso");
      }

      this.#cotizacion = { km: this.#viaticos.distanciaKm(destino), llueve, fuente };
      await this.#actualizarTasa();
    } catch (error) {
      this.#reportar(error);
    } finally {
      boton.disabled = false;
    }
    this.#pintarTotales();
  }

  async #cambiarMoneda() {
    await this.#actualizarTasa();
    this.#pintarTotales();
  }

  async #actualizarTasa() {
    const moneda = this.#el("moneda").value;
    if (moneda === "COP") {
      this.#conversion = { moneda, tasa: 1, fuente: "sin conversión", fecha: null };
      return;
    }
    let factor;
    try {
      factor = await this.#divisas.factor("COP", moneda);
    } catch (error) {
      factor = ServicioDivisas.factorRespaldo("COP", moneda);
      this.#avisar(`Tasa en línea no disponible (${error.message}); se usa una tasa de respaldo.`, "aviso");
    }
    this.#conversion = { moneda, tasa: factor.valor, fuente: factor.fuente, fecha: factor.fecha };
  }

  // null mientras no se haya cotizado
  #viaticosActuales() {
    if (!this.#cotizacion) return null;
    return this.#viaticos.costo(this.#cotizacion.km, this.#cotizacion.llueve, this.#plan.subtotal);
  }

  #pintarTotales() {
    const honorarios = this.#plan.subtotal;
    const viaticos = this.#viaticosActuales();
    const total = honorarios + (viaticos ?? 0);
    const { moneda, tasa, fuente, fecha } = this.#conversion;

    this.#el("tHonorarios").textContent = this.#dinero(honorarios);
    this.#el("tViaticos").textContent = viaticos === null ? "Sin cotizar" : this.#dinero(viaticos);
    this.#el("tTotal").textContent = this.#dinero(total);
    this.#el("tConvertido").textContent = moneda === "COP" ? "—" : this.#dinero(total * tasa, moneda);

    const partes = [];
    if (this.#cotizacion) {
      partes.push(
        `Distancia a la oficina de Medellín: ${Math.round(this.#cotizacion.km)} km. Clima: ${this.#cotizacion.fuente}.`
      );
    }
    if (moneda !== "COP") {
      const actualizada = fecha ? `, actualizada: ${fecha}` : "";
      partes.push(`1 COP = ${Number(tasa.toPrecision(4))} ${moneda} (${fuente}${actualizada}).`);
    }
    this.#el("tDetalle").textContent = partes.join(" ");
  }

  // ---------- 5. pago ----------

  // dibuja los campos del medio elegido; cada clase de pago declara los suyos
  #pintarCamposPago() {
    const Medio = AuditoriaUI.#MEDIOS[this.#el("medioPago").value];
    const contenedor = this.#el("camposPago");
    contenedor.replaceChildren();

    for (const campo of Medio.CAMPOS) {
      const id = `pago-${campo.nombre}`;
      let control;
      if (campo.tipo === "select") {
        control = this.#crear("select", { id, name: campo.nombre, required: true });
        control.append(this.#crear("option", { value: "", textContent: "Selecciona…" }));
        for (const opcion of campo.opciones) {
          control.append(this.#crear("option", { value: opcion.valor, textContent: opcion.etiqueta }));
        }
      } else {
        control = this.#crear("input", {
          id,
          name: campo.nombre,
          type: campo.tipo,
          required: true,
          autocomplete: "off",
          placeholder: campo.ayuda ?? "",
          inputMode: campo.modo ?? "text",
        });
      }
      contenedor.append(this.#crear("label", { htmlFor: id, textContent: campo.etiqueta }), control);
    }
  }

  async #pagar(evento) {
    evento.preventDefault();
    const boton = this.#el("btnPagar");
    boton.disabled = true;
    try {
      this.#exigirListoParaPagar();
      if (this.#conversion.moneda !== this.#el("moneda").value) await this.#actualizarTasa();

      const Medio = AuditoriaUI.#MEDIOS[this.#el("medioPago").value];
      const medio = new Medio(Object.fromEntries(new FormData(this.#el("formPago"))));
      const orden = OrdenAuditoria.crear({
        auditor: this.#auditor,
        plan: this.#plan,
        viaticos: this.#viaticosActuales(),
        moneda: this.#conversion.moneda,
        tasa: this.#conversion.tasa,
        fuenteTasa: this.#conversion.fuente,
      });
      orden.pagar(medio);

      if (!this.#historial.guardar(orden)) {
        this.#avisar("El pago se hizo, pero el navegador no dejó guardar el historial.", "aviso");
      }
      this.#plan.vaciar();
      this.#el("formPago").reset(); // se limpian los datos de pago de la pantalla
      this.#mostrarRecibo(orden);
      this.#avisar("Pago aprobado. Orden generada.", "ok");
    } catch (error) {
      this.#reportar(error);
    } finally {
      boton.disabled = false;
    }
    this.#refrescarPlan();
    this.#pintarHistorial();
  }

  #exigirListoParaPagar() {
    const errores = [];
    if (!this.#auditor) errores.push("Registra al auditor");
    if (this.#plan.vacio) errores.push("Agrega al menos un área al plan");
    if (!this.#cotizacion) errores.push("Cotiza los viáticos antes de pagar");
    if (errores.length > 0) throw new ErrorValidacion(errores);
  }

  // ---------- 6. recibo e historial ----------

  #mostrarRecibo(orden) {
    const contenedor = this.#el("recibo");
    contenedor.replaceChildren();

    const lista = this.#crear("dl", { className: "datos" });
    const fila = (etiqueta, valor) =>
      lista.append(this.#crear("dt", { textContent: etiqueta }), this.#crear("dd", { textContent: valor }));

    fila("Orden", orden.id);
    fila("Fecha", new Date(orden.fecha).toLocaleString("es-CO"));
    fila("Estado", orden.estado);
    fila("Auditor", `${orden.auditor.nombre} (${orden.auditor.correo})`);
    fila("Sede", orden.auditor.destino.nombre);
    for (const item of orden.items) {
      fila(item.nombre, `${item.horas} h × ${this.#dinero(item.tarifaHora)} = ${this.#dinero(item.horas * item.tarifaHora)}`);
    }
    fila("Honorarios", this.#dinero(orden.honorarios));
    fila("Viáticos", this.#dinero(orden.viaticos));
    fila(`Comisión (${orden.pago.medio})`, this.#dinero(orden.comision));
    fila("Total en COP", this.#dinero(orden.total));
    if (orden.moneda !== "COP") {
      fila(`Total en ${orden.moneda}`, this.#dinero(orden.totalConvertido, orden.moneda));
      fila("Tasa usada", `1 COP = ${Number(orden.tasa.toPrecision(6))} ${orden.moneda} (${orden.fuenteTasa})`);
    }
    fila("Medio de pago", `${orden.pago.medio} · ${orden.pago.detalle}`);

    contenedor.append(this.#crear("h3", { textContent: "Recibo" }), lista);
    contenedor.hidden = false;
    contenedor.scrollIntoView({ behavior: "smooth", block: "start" });

    // resaltado breve: así se nota que el recibo se actualizó aunque ya estuviera a la vista
    contenedor.classList.remove("resaltado");
    void contenedor.offsetWidth; // fuerza a reiniciar la animación
    contenedor.classList.add("resaltado");
    contenedor.focus({ preventScroll: true });
  }

  #pintarHistorial() {
    const ordenes = this.#historial.listar().reverse();
    const lista = this.#el("listaHistorial");
    lista.replaceChildren();

    for (const orden of ordenes) {
      lista.append(
        this.#crear(
          "li",
          {},
          this.#crear("span", {
            textContent: `${orden.id} · ${new Date(orden.fecha).toLocaleDateString("es-CO")} · ${this.#dinero(orden.total)} · ${orden.estado}`,
          }),
          this.#crear("button", {
            type: "button",
            className: "secundario",
            textContent: "Ver recibo",
            dataset: { orden: orden.id },
          })
        )
      );
    }
    this.#el("historialVacio").hidden = ordenes.length > 0;
    this.#el("btnBorrarHistorial").hidden = ordenes.length === 0;
  }

  #verOrden(id) {
    const orden = this.#historial.listar().find((o) => o.id === id);
    if (orden) this.#mostrarRecibo(orden);
  }

  #borrarHistorial() {
    this.#historial.borrar();
    this.#pintarHistorial();
  }
}
