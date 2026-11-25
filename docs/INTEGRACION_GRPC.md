# Integración de llamadas a procedimientos remotos (gRPC) en Smart-Parking

## ¿Qué se integró?
Un **servicio gRPC** (Remote Procedure Call de Google, sobre HTTP/2 y Protocol Buffers) dentro del backend de Smart-Parking.
El servicio expone las operaciones principales del estacionamiento como **procedimientos remotos** definidos en un contrato
`.proto`. La API REST (Express) actúa como **cliente gRPC**: cuando la web pide el aforo, Express no consulta la base de datos
directamente, sino que **llama al procedimiento remoto** `ConsultarAforo`.

```
 Navegador (Next.js, Vercel)
        │  HTTP/JSON  GET /api/aforo
        ▼
 API REST (Express, Render) ── cliente gRPC ──►  Servidor gRPC SmartParking  ──►  PostgreSQL (Supabase)
                                HTTP/2 + Protobuf      (grpc/servidor.js)
                                       ▲
 Terminal: npm run rpc:demo ───────────┘  (otro cliente gRPC, puede estar en otra computadora)
```

## Archivos
| Archivo | Qué hace |
|---|---|
| `backend/grpc/smartparking.proto` | **Contrato** (IDL): servicio, procedimientos y mensajes |
| `backend/grpc/cargar.js` | Carga el `.proto` con `@grpc/proto-loader` y lee la configuración (puerto, destino) |
| `backend/grpc/servidor.js` | **Servidor gRPC**: implementa cada procedimiento usando el modelo y la base de datos |
| `backend/grpc/cliente.js` | **Cliente gRPC** que usa Express (con tiempo límite y conversión de errores gRPC → HTTP) |
| `backend/grpc/demo.js` | Cliente de demostración por terminal (todas las llamadas + streaming) |
| `backend/controlador/rpc_controlador.js` | Endpoints `/api/rpc/...` que muestran cada llamada en la web |
| `web/pages/operador/rpc.js` | Página **Servicio gRPC** del operador |

## Procedimientos remotos
| Procedimiento | Tipo | Solicitud → Respuesta | Uso en el sistema |
|---|---|---|---|
| `ConsultarAforo` | Unario | `Vacio` → `Aforo` | `GET /api/aforo` (página de inicio y panel del operador) |
| `ConsultarDisponibilidad` | Unario | `SolicitudEstacionamiento` → `Disponibilidad` | Niveles y sectores (CU-2.1) |
| `ConsultarBoleto` | Unario | `SolicitudFolio` → `Boleto` | Datos y cobro de un boleto (caseta) |
| `CalcularCobro` | Unario | `SolicitudCobro` → `Cobro` | Regla "por hora o fracción, mínimo 1 hora" (RF-1.5) |
| `VigilarDisponibilidad` | **Streaming del servidor** | `SolicitudEstacionamiento` → `stream Disponibilidad` | Disponibilidad en tiempo real cada 2 s (RNF-1) |

## Conceptos de sistemas distribuidos aplicados
- **Transparencia de ubicación:** Express llama `llamar('ConsultarAforo')` igual que una función local; el servidor puede estar
  en el mismo contenedor o en otra computadora (`GRPC_DESTINO=ip:puerto`).
- **IDL y serialización:** el contrato `.proto` define tipos fijos (`int32`, `double`, `string`, `bool`, `repeated`); los
  mensajes viajan en binario (Protocol Buffers), más compactos que JSON.
- **Stub cliente / skeleton servidor:** `@grpc/proto-loader` genera ambos a partir del `.proto`.
- **Tiempo límite (deadline):** cada llamada tiene 5 s (3 s para el aforo); si se vence, el cliente recibe `DEADLINE_EXCEEDED`.
- **Manejo de fallas:** si el servidor gRPC no responde (`UNAVAILABLE`), `/api/aforo` consulta directo a la base de datos para que
  la web siga funcionando; la respuesta indica `"via": "gRPC"` o `"via": "directo"`. `/salud` reporta `"grpc": "ok"`.
- **Códigos de estado:** errores de negocio → `INVALID_ARGUMENT` (400), `NOT_FOUND` (404), `FAILED_PRECONDITION` (409);
  errores de la base de datos → `INTERNAL` sin mostrar detalles.
- **Comunicación en flujo (streaming):** `VigilarDisponibilidad` mantiene abierta la llamada y envía actualizaciones; si el
  cliente cancela, el servidor deja de enviar.

## Permisos
Las solicitudes llevan `id_operador`: cuando lo manda la página del operador, el servidor gRPC solo responde con sus
propios estacionamientos y boletos (si pide uno ajeno responde `PERMISSION_DENIED`, que la API convierte en 403).
Con `id_operador = 0` (vista pública y `npm run rpc:demo`) consulta todos.

## Cómo probarlo
### En tu computadora (dos procesos = cliente y servidor separados)
```bash
cd backend
npm install
# Terminal 1: servidor gRPC
npm run rpc:servidor
# Terminal 2: cliente de demostración
npm run rpc:demo            # o: npm run rpc:demo -- 000001   (consulta ese folio)
```
Para usar dos computadoras de la misma red: en la que tiene el servidor pon `GRPC_HOST=0.0.0.0` en `.env`;
en la otra, `GRPC_DESTINO=IP_DEL_SERVIDOR:50051 npm run rpc:demo`.

### API completa (Express + gRPC en un solo comando)
```bash
npm start     # inicia el servidor gRPC en 127.0.0.1:50051 y después la API REST en el puerto 3001
```
- `http://localhost:3001/salud` → `{"api":"ok","base_de_datos":"ok","grpc":"ok"}`
- `http://localhost:3001/api/aforo` → incluye `"via":"gRPC"`
- En la web, entra como **operador** → menú **Servicio gRPC**: cada botón hace una llamada y muestra la respuesta y el tiempo.

### En Render
No hay que configurar nada: `npm start` levanta ambos servidores en el mismo contenedor y Express se conecta a gRPC por
`127.0.0.1` (el puerto 50051 no queda expuesto a internet). Revisa `https://TU-API.onrender.com/salud`.

## Variables de entorno (opcionales)
| Variable | Por defecto | Para qué |
|---|---|---|
| `GRPC_PUERTO` | `50051` | Puerto del servidor gRPC |
| `GRPC_HOST` | `127.0.0.1` | Dónde escucha (`0.0.0.0` para aceptar otras computadoras) |
| `GRPC_DESTINO` | `127.0.0.1:50051` | A qué servidor se conectan los clientes |
| `GRPC_INICIAR` | `true` | `false` = `npm start` no levanta el servidor gRPC (usa uno externo en `GRPC_DESTINO`) |
