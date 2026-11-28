# Orden de auditoría — Proyecto integrador

Prototipo de una Web App de una sola página para armar una orden de auditoría: el auditor elige las áreas y las horas, el sistema cotiza los viáticos según la distancia y el clima de la sede, convierte el valor a USD o EUR y se paga con Tarjeta, PSE o Nequi. Es la continuación del registro de auditorías de la Unidad 2.

Proyecto integrador — Lenguaje de Programación para la Web (3.er corte). HTML5 + CSS3 + JavaScript ES6+ sin frameworks, con POO estricta y dos servicios API externos.

## Cómo ejecutarlo

Los módulos ES no cargan si se abre `index.html` con doble clic (`file://`). Hay que abrirlo desde un servidor. Con el servidor del proyecto:

```
npm install
npm start
```

Abrir http://localhost:3000/integrador/

Otras opciones: la extensión Live Server de VS Code (abriendo la carpeta `integrador`) o `npx serve integrador`. La geolocalización del navegador solo funciona en `localhost` o HTTPS.

## Caso de uso: adaptación del enunciado

El profesor autorizó seguir con el caso de auditorías en lugar de Coquito Amarillo. Cada pieza del enunciado tiene su equivalente:

| Enunciado (tienda) | Este proyecto (auditorías) |
|---|---|
| Cliente | Auditor responsable, con la sede donde se audita |
| Catálogo de productos (JSON) | Áreas a auditar (JSON): riesgo, horas disponibles y tarifa por hora |
| Stock | Horas disponibles de cada área |
| Carrito | Plan de auditoría |
| Envío según distancia y clima | Viáticos de desplazamiento según la distancia a la oficina de Medellín y la lluvia |
| Total en COP convertido a USD/EUR | Honorarios + viáticos en COP, convertidos a USD o EUR |
| Pago con Tarjeta, PSE o Nequi | Pago de los honorarios con los mismos tres medios |
| Transacción | Orden de auditoría |

## Requerimientos funcionales

| ID | Requerimiento | Dónde se cumple |
|---|---|---|
| RF-01 | Registrar al usuario con validaciones dentro de las clases | `Usuario`, `Auditor` (nombre, correo, sede y autorización de datos) |
| RF-02 | Catálogo desde un JSON | `data/areas.json` → `Area.desdeJSON()` |
| RF-03 | Agregar, quitar y modificar cantidades sin pasarse del stock | `PlanAuditoria.agregar / quitar / establecer`, apoyado en `Area.reservar / liberar` |
| RF-04 | Cotizar el envío por distancia y clima (API 2) | `ServicioViaticos` + `ServicioClima` + `ServicioUbicacion` |
| RF-05 | Totales en COP y conversión a USD/EUR (API 1) | `ServicioDivisas` |
| RF-06 | Pago con Tarjeta, PSE o Nequi; cada medio valida sus datos | `MedioPago` y subclases |
| RF-07 | Transacción con id, fecha, tasa usada y estado, y recibo | `OrdenAuditoria` y el recibo en `AuditoriaUI` |
| RF-08 | Historial en `localStorage` (`toJSON()` y método estático) | `HistorialOrdenes`, `OrdenAuditoria.toJSON()` y `OrdenAuditoria.desdeJSON()` |

## Diagrama de clases

```mermaid
classDiagram
  class Usuario {
    <<abstracta>>
    -id
    -nombre
    -correo
    +get id / nombre / correo
    +describir()*
    +static erroresContacto(nombre, correo)
  }
  class Auditor {
    -destino
    +get destino
    +describir()
  }
  class Area {
    -codigo
    -nombre
    -riesgo
    -horas
    -tarifaHora
    +get horasDisponibles
    +reservar(horas)
    +liberar(horas)
    +static desdeJSON(o)
  }
  class ItemPlan {
    -area
    -horas
    +get subtotal
  }
  class PlanAuditoria {
    -items : Map
    +agregar(area, horas)
    +quitar(codigo, horas)
    +establecer(codigo, horas)
    +get subtotal
    +cancelar()
  }
  class OrdenAuditoria {
    -id
    -fecha
    -estado
    -auditor
    -items
    -viaticos
    -moneda
    -tasa
    -pago
    +get total
    +pagar(medio)
    +toJSON()
    +static crear(datos)
    +static desdeJSON(o)
  }
  class HistorialOrdenes {
    +guardar(orden)
    +listar()
    +borrar()
  }
  class MedioPago {
    <<abstracta>>
    +procesar(monto)
    +validar()*
    +calcularComision(monto)*
  }
  class PagoTarjeta {
    +calcularComision(monto)
  }
  class PagoPSE {
    +calcularComision(monto)
  }
  class PagoNequi {
    +calcularComision(monto)
  }
  class ServicioDivisas {
    <<servicio · API 1>>
    +factor(de, a)
    +convertir(valor, de, a)
  }
  class ServicioClima {
    <<servicio · API 2>>
    +actual(lat, lon)
  }
  class ServicioViaticos {
    <<servicio>>
    +distanciaKm(destino)
    +costo(km, llueve, honorarios)
  }
  class ServicioUbicacion {
    <<servicio · Geolocation>>
    +actual()
  }
  class AuditoriaUI {
    <<controlador>>
    +iniciar()
  }
  class ErrorValidacion {
    +get errores
  }

  Usuario <|-- Auditor
  MedioPago <|-- PagoTarjeta
  MedioPago <|-- PagoPSE
  MedioPago <|-- PagoNequi
  Error <|-- ErrorValidacion
  PlanAuditoria "1" *-- "0..*" ItemPlan
  ItemPlan --> Area
  OrdenAuditoria --> MedioPago : pagar(medio)
  HistorialOrdenes ..> OrdenAuditoria : guarda y reconstruye
  AuditoriaUI ..> PlanAuditoria : usa
  AuditoriaUI ..> OrdenAuditoria : crea
  AuditoriaUI ..> HistorialOrdenes : usa
  AuditoriaUI ..> ServicioDivisas : usa
  AuditoriaUI ..> ServicioClima : usa
  AuditoriaUI ..> ServicioViaticos : usa
  AuditoriaUI ..> ServicioUbicacion : usa
```

Triángulo: herencia · rombo relleno: composición · flecha continua: asociación · flecha discontinua: dependencia de uso. `*` marca un método abstracto.

## Pilares de POO

| Pilar | Dónde se ve |
|---|---|
| Abstracción | `Usuario` y `MedioPago` son abstractas: lanzan error si se instancian directamente (`new.target`) y sus métodos abstractos lanzan error si una subclase no los redefine. |
| Encapsulamiento | El estado sensible usa campos `#` con getters (`Area`, `OrdenAuditoria`, `Usuario`, `PlanAuditoria`). La orden expone objetos congelados (`Object.freeze`). |
| Herencia | `Auditor extends Usuario`; `PagoTarjeta`, `PagoPSE` y `PagoNequi extends MedioPago`; `ErrorValidacion extends Error`. |
| Polimorfismo | `OrdenAuditoria.pagar(medio)` llama a `medio.procesar()` sin saber qué medio es. Cada subclase valida sus datos y calcula su comisión. La interfaz dibuja el formulario de cada medio con `Medio.CAMPOS`, sin `if` por medio. |
| Composición | `PlanAuditoria` se compone de `ItemPlan`, y cada ítem tiene un `Area`. |

## Cambios respecto al diagrama propuesto

| Cambio | Justificación |
|---|---|
| `Cliente` → `Auditor` | El caso es de auditorías. Conserva la herencia desde `Usuario` y la sede (ciudad y coordenadas). |
| `Producto` → `Area` | Es el elemento del catálogo. `reservar()` y `liberar()` cumplen el papel del stock. |
| `Carrito` / `ItemCarrito` → `PlanAuditoria` / `ItemPlan` | Mismo diseño (composición con un `Map`), con horas en lugar de unidades. |
| `Transaccion` → `OrdenAuditoria` | Es el registro de lo cobrado, con la tasa usada y el estado. |
| `ServicioEnvio` → `ServicioViaticos` | En auditorías no se envía un producto: se desplaza una persona. La fórmula (haversine y recargo por lluvia) es la misma. |
| `CheckoutUI` → `AuditoriaUI` | Mismo rol de controlador. |
| Se agrega `ServicioUbicacion` | Aísla la Geolocation API del navegador, igual que los otros servicios aíslan lo externo. |
| Se agrega `HistorialOrdenes` | Evita meter el acceso a `localStorage` dentro de `OrdenAuditoria`. Una clase, una responsabilidad. |
| Se agrega `ErrorValidacion` | Lleva la lista completa de errores, para mostrarlos todos a la vez en lugar de uno por uno. |
| Se agrega `Identificador` | Genera los ids únicos de usuarios y órdenes en un solo lugar. |
| `ServicioDivisas` tiene `factor()` y `convertir()` | `factor()` entrega la tasa y la fecha, que la orden guarda; `convertir()` es la conversión directa. |

## Servicios API externos

| Servicio | Uso | Clave |
|---|---|---|
| [ExchangeRate-API](https://www.exchangerate-api.com) · `https://open.er-api.com/v6/latest/USD` | Tasas de cambio COP → USD/EUR | No requiere. Exige atribución visible (aparece en el pie de la página). |
| [Open-Meteo](https://open-meteo.com) · `https://api.open-meteo.com/v1/forecast` | Clima actual de la sede, para el recargo por lluvia | No requiere (uso no comercial). Licencia CC BY 4.0. |
| Geolocation API del navegador | Coordenadas del auditor | Permiso del usuario; solo en HTTPS o `localhost`. |

**Si una API falla, la compra continúa:**
- Sin clima: se asume tiempo seco y se avisa al usuario.
- Sin tasa de cambio: se usa una tasa de respaldo aproximada, marcada como tal en el recibo.
- Sin geolocalización: el usuario elige la ciudad de la lista.

## Datos personales y seguridad

- El formulario muestra el aviso de privacidad y pide la autorización de tratamiento (Ley 1581 de 2012). `Auditor` rechaza el registro si no se autoriza.
- Los datos de tarjeta, documento y celular se validan en memoria. Cada medio los descarta al terminar de procesar el pago (`descartarDatosSensibles()`), y el recibo y el historial solo guardan un detalle seguro (por ejemplo, "Tarjeta terminada en 1111").
- Los textos se insertan en la página con `textContent`, nunca con `innerHTML`, para evitar inyección de HTML.
- El historial queda solo en el navegador (`localStorage`) y se puede borrar desde la página.

## Estructura

```
integrador/
├── index.html
├── css/estilos.css
├── data/
│   ├── areas.json
│   └── ciudades.json
├── js/
│   ├── main.js
│   ├── modelo/     Usuario · Auditor · Area · ItemPlan · PlanAuditoria · OrdenAuditoria
│   │               HistorialOrdenes · ErrorValidacion · Identificador
│   ├── pagos/      MedioPago · PagoTarjeta · PagoPSE · PagoNequi
│   ├── servicios/  ServicioDivisas · ServicioClima · ServicioViaticos · ServicioUbicacion
│   └── ui/         AuditoriaUI
└── README.md
```

Las capas solo dependen hacia abajo: la interfaz conoce al modelo y a los servicios; el modelo no conoce el DOM ni las URL de las API.

## Datos de prueba

- Tarjeta válida (número de prueba, pasa el algoritmo de Luhn): `4111 1111 1111 1111`, vencimiento futuro (por ejemplo `08/40`) y cualquier CVV de 3 dígitos.
- PSE: cualquier banco de la lista, tipo de persona y documento de 5 a 12 dígitos.
- Nequi: celular de 10 dígitos que empiece por 3, por ejemplo `3001234567`.
- Los viáticos no se cobran desde $3.000.000 en honorarios (política ilustrativa).
- Las tarifas, las comisiones y los montos son ilustrativos.

## Créditos

- **Autor:** Jaime Andrés Fernández López (trabajo individual) · GitHub: [jaanferlop](https://github.com/jaanferlop)
- **Asignatura:** Lenguajes de Programación para la Web (LPW01) · Ingeniería de Software · Fundación Universitaria María Cano · 2026-2
- **Docente:** Luis Fernando Sánchez Pérez
- **Base del enunciado:** proyecto integrador "Coquito Amarillo SAS" (empresa ficticia con fines académicos), adaptado al caso de auditorías con autorización del docente.
- **Datos externos:** tasas de cambio de [ExchangeRate-API](https://www.exchangerate-api.com) y clima de [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0).
