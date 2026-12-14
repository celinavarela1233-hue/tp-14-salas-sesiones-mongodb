# tp-14-salas-sesiones-mongodb

## Instalacion
- Se crea el repositorio en gitHub, se clona el respositorio y se lo ubica en la carpeta

## Crear y configurar el archivo .env basado en .env.example
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://USUARIO:CLAVE@HOST/reservas_salas_u14?retryWrites=true&w=majority
SESSION_SECRET=

## comprobación y Ejecución
Verificar formato y linter: npm run check

Comprobar conexión: node --env-file=.env scripts/comprobar-conexion.js

Iniciar servidor: node --env-file=.env src/index.js


## Autenticacion, sesiones y control de acceso
° Registro e ingresos:
 - Rutas web: /auth/registro, /auth/login y /auth/salir.

 - Rutas API: /api/auth/registro, /api/auth/login, /api/auth/sesion y /api/auth/salir

° Persistencia de sesión:

 - Las sesiones se almacenan en la colección sesiones de MongoDB Atlas a través de connect-mongo, identificada por la cookie reservas.sid.

 - Las contraseñas se almacenan hasheadas con bcryptjs (nunca en texto plano).

° Rutas públicas (lectura):

 - Navegación principal (/), listado, búsqueda, filtros y detalle de reservas.

° Rutas protegidas (escritura):

 - Requieren sesión activa (exigirSesion) para crear, editar, cambiar estado o eliminar reservas tanto desde las vistas web como desde los endpoints de la API (POST, PUT, PATCH, DELETE).


## Estructura del proyecto
├── public/               # Archivos estáticos (CSS, etc.)
├── src/
│   ├── config/           # Conexión a MongoDB y configuración de sesión
│   ├── controladores/    # Controladores de reservas y autenticación
│   ├── middleware/       # Autenticación, validación, logs y manejo de errores
│   ├── modelos/          # Esquemas y modelos de Mongoose (Reserva, Usuario)
│   ├── rutas/            # Routers web y API de reservas y auth
│   ├── servicios/        # Lógica de negocio y acceso a datos en MongoDB
│   ├── app.js            # Configuración de Express y middlewares
│   └── index.js          # Punto de entrada y ciclo de conexión/servidor
├── views/                # Plantillas EJS (layouts, auth, reservas, inicio)
├── .env.example          # Plantilla de variables de entorno
└── package.json


## Explicar lo que se comprobó
Probé la aplicación conectada a MongoDB Atlas sobre la base `reservas_salas_u14`. Verifiqué que el inicio y el listado de reservas cargan sin sesión, que entrar a rutas de escritura sin sesión redirige al login (o devuelve `401` en la API), y que al registrar un usuario como `alumno.prueba@ejemplo.com` y luego iniciar sesión se habilita crear, editar, cambiar estado y eliminar reservas guardándose en Atlas.

- ¿Qué se guarda en `usuarios` y en `sesiones`?
 En `usuarios` guardo el correo (normalizado) y el hash de la contraseña generado con `bcryptjs`, nunca la clave en texto plano. En `sesiones` guardo los datos de la sesión activa (como el usuario autenticado y su vencimiento) asociados al identificador de sesión.

- ¿Por qué no comparamos dos hashes nuevos?
 Porque cada vez que se genera un hash con `bcryptjs` se usa un *salt* distinto y el resultado cambia; para validar hay que comparar la contraseña ingresada contra el hash ya guardado.

- ¿Qué envía la cookie?
 La cookie `reservas.sid` envía solo el ID firmado de la sesión (no los datos del usuario ni la contraseña), con `HttpOnly` y `SameSite=Lax`.

- ¿Por qué registrar no inicia sesión?
 Porque el registro solo crea la cuenta en la base y pide iniciar sesión después como paso separado para abrir la sesión.

- ¿Qué se invalida al salir?
 Al cerrar sesión destruyo el registro de la sesión en el servidor y borro la cookie `reservas.sid` del navegador, así que ese ID ya no sirve para entrar a rutas protegidas.