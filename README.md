# API de personas y requerimientos (MongoDB)

API REST hecha con Node.js, Express y Mongoose para gestionar personas de un equipo (con sus habilidades) y requerimientos. Calcula qué personas encajan mejor con cada requerimiento. Tiene registro y login con JWT, roles (`admin` y `lector`) y validación con Zod. No tiene frontend: se prueba con Postman o EchoAPI.

## Autores

- David Erazo
- Jose Illera

## Instalación y ejecución

Requisitos: Node.js 18 o superior y MongoDB en local (o una base en MongoDB Atlas).

```bash
npm install
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
npm run seed                # carga datos de ejemplo (borra los datos previos)
npm run dev                 # arranca con nodemon en http://localhost:3000
```

`npm start` arranca sin reinicio automático.

## Variables de entorno

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `PORT` | Puerto de la API | `3000` |
| `MONGODB_URI` | Conexión a MongoDB | `mongodb://127.0.0.1:27017/cv_matching` |
| `JWT_SECRET` | Secreto para firmar los tokens | un texto largo y aleatorio |
| `JWT_EXPIRES_IN` | Caducidad del token | `1h` |

El archivo `.env` no se sube al repositorio. Si falta una variable, la API lo indica y no arranca.

## Usuarios de ejemplo

`npm run seed` crea estos usuarios (solo para desarrollo):

| Rol | Email | Contraseña |
| --- | --- | --- |
| `admin` | `admin@example.com` | `Admin12345` |
| `lector` | `lector@example.com` | `Lector12345` |

Un usuario registrado sin campo `rol` queda como `lector` (usuario normal).

## Autenticación

1. `POST /api/auth/login` devuelve un token JWT.
2. Las demás rutas lo piden en la cabecera `Authorization: Bearer <token>`.

Las contraseñas se guardan cifradas con bcrypt.

## Endpoints

**Permisos:** todas las rutas, salvo las de `/api/auth`, piden token. Eliminar es solo para `admin`.

### Autenticación

| Método | Ruta | Descripción | Respuesta |
| --- | --- | --- | --- |
| POST | `/api/auth/registro` | Crea un usuario (`email`, `password` de 8 caracteres o más) | 201 |
| POST | `/api/auth/login` | Devuelve el token | 200 |

### Personas (recurso principal)

| Método | Ruta | Acceso | Descripción | Respuesta |
| --- | --- | --- | --- | --- |
| POST | `/api/personas` | Con token | Crea una persona (validada con Zod) | 201 |
| GET | `/api/personas` | Con token | Lista con filtros y paginación | 200 |
| GET | `/api/personas/:id` | Con token | Obtiene una persona | 200 |
| PATCH | `/api/personas/:id` | Con token | Edita una persona (validada con Zod) | 200 |
| DELETE | `/api/personas/:id` | Solo admin | Elimina una persona | 200 |
| PATCH | `/api/personas/:id/habilidades` | Solo admin | Agrega, quita o actualiza habilidades | 200 |
| PATCH | `/api/personas/:id/etiquetas` | Solo admin | Agrega etiquetas o quita la última | 200 |

Filtros del listado (opcionales): `perfil`, `nombre`, `habilidad`, `ciudad`, `etiquetas`, `ordenar`, `campos`, `pagina` y `tamanio`. Ejemplo: `/api/personas?perfil=desarrollador&ciudad=Popayan`.

Cuerpo mínimo para crear:

```json
{ "nombre": "Ana Pérez", "email": "ana@example.com", "perfil": "desarrollador" }
```

`perfil` acepta `funcional` o `desarrollador`. También acepta `contacto`, `habilidades`, `etiquetas`, `disponibilidadHoras` y `activo`.

### Requerimientos (segunda colección)

| Método | Ruta | Acceso | Descripción | Respuesta |
| --- | --- | --- | --- | --- |
| POST | `/api/requerimientos` | Con token | Crea un requerimiento | 201 |
| GET | `/api/requerimientos` | Con token | Lista (filtro `estado`) | 200 |
| GET | `/api/requerimientos/:id` | Con token | Obtiene uno | 200 |
| PATCH | `/api/requerimientos/:id` | Con token | Edita uno | 200 |
| DELETE | `/api/requerimientos/:id` | Solo admin | Elimina uno | 200 |
| GET | `/api/requerimientos/:id/matching` | Con token | Ranking de personas para el requerimiento | 200 |

### Asignaciones y reportes

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| POST | `/api/asignaciones` | Solo admin | Asigna una persona a un requerimiento |
| GET | `/api/asignaciones` | Con token | Lista las asignaciones |
| GET | `/api/reportes/perfiles` | Con token | Personas por perfil |
| GET | `/api/reportes/habilidades` | Con token | Habilidades más comunes |

## Errores

Todas las respuestas de error son JSON, con la forma `{ "status": "error", "message": "..." }`, y nunca muestran la traza.

| Código | Cuándo |
| --- | --- |
| 400 | Datos inválidos (Zod o Mongoose), id con formato incorrecto o JSON mal formado |
| 401 | Falta el token, es inválido o caducó, o las credenciales son incorrectas |
| 403 | El rol no tiene permiso (por ejemplo, un `lector` que intenta eliminar) |
| 404 | El recurso no existe o la ruta no existe |
| 409 | Valor duplicado (email o título ya registrados) |

## Estructura

```
src/
  models/        Esquemas de Mongoose (Persona, Requerimiento, Asignacion, Usuario)
  routes/        Rutas y permisos
  controllers/   Lógica de cada endpoint
  validators/    Esquemas de Zod
  middlewares/   Autenticación, roles, validación y errores
scripts/seed.js  Datos de ejemplo
postman/         Colección para probar la API
```
