# Tarea 1 - Contenerización

**Estudiantes:** David López Murillo - Tomas Blandon

## Instrucciones para la ejecución

### Requisitos

* Tener Docker instalado y en ejecución.
* Tener el repositorio de GitHub clonado en el entorno local.

### Paso a paso

Se asume que el usuario ya tiene el repositorio de GitHub clonado en su entorno local.

1. Una vez que se tienen los archivos del proyecto, abrir una terminal y dirigirse al directorio `Tarea_1/server` mediante el siguiente comando:

   ```bash
   cd X:/XXX/XXX/Tarea_1/server
   ```

2. Copiar el contenido del archivo `.env.example` a un nuevo archivo `.env` y configurar las variables de entorno según las necesidades del entorno de ejecución.

3. Ejecutar el siguiente comando para iniciar los servicios:

   ```bash
   docker compose up
   ```

   Este comando se encargará de crear y levantar los diferentes servicios definidos en el proyecto, incluyendo la base de datos.

   * El volumen de la base de datos se creará en el directorio `/server/dbVolumen`.
   * Si es la primera vez que se crea el volumen, se insertarán automáticamente los datos de prueba correspondientes.

4. Para detener los servicios, ejecutar:

   ```bash
   docker compose down
   ```

   Este comando detendrá y eliminará los contenedores, pero no eliminará el volumen de la base de datos, por lo que los datos persistirán para futuras ejecuciones.

## Justificaciones

### Dockerfile del servicio

* Para la creación del servicio HTTPS se utilizó TypeScript, por lo que se optó por usar `node:18-alpine`. La versión "Alpine" es una versión más ligera de Node.js, pero cuenta con todos los requisitos necesarios para el funcionamiento del servicio.

* Para excluir los archivos que no son necesarios para la construcción de la imagen, se optó por usar `.dockerignore`, lo que permite agregar tanto archivos como directorios para que sean ignorados durante la construcción de la imagen.

#### Docker Compose

* Para la orquestación de los servicios se optó por usar `healthcheck`, por lo que el servicio `Tarea1Server` no inicia su levantamiento en Docker hasta que se compruebe que tanto la base de datos como el servicio de Keycloak estén funcionando correctamente.

## Pruebas

### Unitarias
### integración
### Como ejecutar