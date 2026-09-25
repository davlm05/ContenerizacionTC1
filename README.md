# Tarea 1 - Contenerización

**Estudiantes:** David López Murillo - Tomás Blando - Lindsay Marín

## Estructura del proyecto

```bash
TC1-Contenerizacion/
├── k8s/
│   ├── base/
│   │   ├── config.yaml
│   │   ├── keycloak.yaml
│   │   ├── kustomization.yaml
│   │   ├── postgres-init-cm.yaml
│   │   ├── postgres.yaml
│   │   └── server.yaml
│   └── overlays/
│       └── dev/
│           └── kustomization.yaml
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── keycloak.ts
│   │   ├── middleware/
│   │   │   └── auth.ts
│   │   ├── db.ts
│   │   └── index.ts
│   ├── tests/
│   │   ├── helpers/
│   │   ├── integration/
│   │   └── unit/
│   ├── .env.example
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── init.sql
│   ├── jest.config.js
│   ├── package-lock.json
│   ├── package.json
│   ├── realm-keycloak.json
│   └── tsconfig.json
├── kind-config.yaml
├── README.md
└── TC1_Contenerizacion.pdf
```

## Instrucciones para la ejecución

### Requisitos

* Tener Docker instalado y en ejecución.
* Tener el repositorio de GitHub clonado en el entorno local.
* Para el despliegue con Kubernetes, contar con `kubectl` y `kind` instalados en el sistema.
* Tener Node.js y npm instalados para ejecutar las pruebas automatizadas.

### Ejecución con Docker Compose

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

# Ejecución con Kubernetes (Docker Desktop)

Se asume que la terminal se encuentra abierta en la raíz del proyecto (`Tarea_1`) y que la opción **Enable Kubernetes** está activada en la configuración de Docker Desktop.

## 1. Construir la imagen de Docker

Dirigirse al directorio `server` y construir la imagen de Docker del servicio:

```bash
cd server
docker build -t tarea1-server:latest .
cd ..
```

## 2. Configurar el contexto de Kubernetes

Asegurarse de que el contexto de `kubectl` esté apuntando al clúster de Docker Desktop:

```bash
kubectl config use-context docker-desktop
```

## 3. Desplegar la infraestructura

Desplegar toda la infraestructura utilizando **Kustomize**. Esto incluye:

* Base de datos
* Servidor de TypeScript
* Keycloak

Ejecutar:

```bash
kubectl apply -k k8s/overlays/dev
```

> **Nota:** En este entorno, la inicialización de la base de datos es manejada directamente por Kubernetes mediante el montaje de un `ConfigMap` que contiene las instrucciones SQL. Esto permite aligerar la responsabilidad del servidor.

## 4. Comprobar el estado de los servicios

Para comprobar que los servicios se están ejecutando y verificar cuándo estén listos, revisar el estado de los pods:

```bash
kubectl get pods
```

Los pods deben aparecer con un estado similar a:

```text
NAME                         READY   STATUS    RESTARTS   AGE
...
```

Esperar hasta que los pods necesarios se encuentren en estado `Running` y estén listos.

## 5. Eliminar los recursos

Para eliminar todos los recursos desplegados y limpiar el entorno, ejecutar:

```bash
kubectl delete -k k8s/overlays/dev
```

Esto eliminará los recursos definidos en el overlay de desarrollo de Kustomize.


## Justificaciones

### Dockerfile del servicio

* Para la creación del servicio HTTPS se utilizó TypeScript, por lo que se optó por usar `node:18-alpine`. La versión "Alpine" es una versión más ligera de Node.js, pero cuenta con todos los requisitos necesarios para el funcionamiento del servicio.

* Para excluir los archivos que no son necesarios para la construcción de la imagen, se optó por usar `.dockerignore`, lo que permite agregar tanto archivos como directorios para que sean ignorados durante la construcción de la imagen.

### Diferencias y configuración: Docker Compose vs. Kubernetes

* **Manejo del Entorno y Orquestación:**
  * **Docker Compose**  Se optó por usar `healthcheck`, por lo que el servicio `Tarea1Server` no inicia su levantamiento en Docker hasta que se compruebe que tanto la base de datos como el servicio de Keycloak estén funcionando correctamente.
  * **Kubernetes** Se implementó utilizando *Kustomize* para modularizar la infraestructura separando los recursos en `k8s/base` y `k8s/overlays`. Kubernetes gestiona el levantamiento de los servicios mediante pruebas de salud (*Liveness* y *Readiness Probes*).

* **Inicialización de la Base de Datos:**
  * En **Compose**, se monta un volumen local para inyectar el script directamente.
  * En **Kubernetes**, `init.sql` se empaqueta en un recurso tipo `ConfigMap`. Posteriormente, Kubernetes monta este archivo directamente en el contenedor de PostgreSQL.

* **Gestión de Variables y Seguridad:**
  * En lugar de depender exclusivamente de archivos `.env` convencionales, la configuración de Kubernetes centraliza las variables del sistema y credenciales a través de recursos nativos (`ConfigMap` y `Secret`).

## Pruebas de API (PowerShell / Windows)

La API se ejecuta por defecto en:

```text
http://localhost:8080
```

### Autorización

Los endpoints que permiten **crear, actualizar y eliminar usuarios** requieren autenticación y el rol `admin`.

Para realizar estas operaciones, se debe enviar el token en el header:

```text
Authorization: Bearer <TOKEN>
```

El siguiente bloque obtiene un token válido y deja preparado el header
`$headers`. Se puede copiar y pegar tal cual:

```powershell
$bodyToken = @{
    client_id     = "tc1-db"
    client_secret = "**********"
    username      = "juanprueba"
    password      = "passwordAdmin"
    grant_type    = "password"
}

$response = Invoke-RestMethod `
    -Uri "http://localhost:8001/realms/ContenerizacionTC1/protocol/openid-connect/token" `
    -Method Post `
    -ContentType "application/x-www-form-urlencoded" `
    -Body $bodyToken

$token = $response.access_token

$headers = @{ "Authorization" = "Bearer $token" }
```

> **Sobre `client_secret`:** el valor son diez asteriscos literales, no un dato
> censurado. El realm se exportó con el secret enmascarado en
> `realm-keycloak.json`, y Keycloak lo importa tal cual, por lo que ese es el
> secret efectivo del cliente `tc1-db`.

El token expira a los pocos minutos. Si una operación protegida responde `401`,
se vuelve a ejecutar el bloque anterior.

---

### 1. Comprobar estado del servidor (Health & Ready)

#### Health

Este endpoint comprueba que el servidor esté funcionando.

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/health" `
    -Method Get
```

Respuesta esperada:

```json
{
  "status": "ok"
}
```

#### Ready

Este endpoint comprueba que el servidor pueda conectarse correctamente a la base de datos.

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/ready" `
    -Method Get
```

Si la base de datos está disponible:

```json
{
  "status": "ready",
  "database": "connected"
}
```

---

### 2. Listar usuarios

Este endpoint no requiere autenticación.

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users" `
    -Method Get
```

También permite filtrar usuarios mediante parámetros de consulta:

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users?name=Carlos" `
    -Method Get
```

Filtros disponibles:

```text
document
name
lastname
age
```

Por ejemplo:

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users?lastname=Perez&age=30" `
    -Method Get
```

---

### 3. Crear un nuevo usuario

Este endpoint requiere:

* Token de autenticación.
* Rol `admin`.

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users" `
    -Method Post `
    -Headers $headers `
    -ContentType "application/json" `
    -Body '{"name":"Carlos","lastname":"Perez","document":"111222333","address":"San Jose","age":30,"email":"carlos@example.com","phone":"8888-8888"}'
```

Los campos obligatorios son:

```text
name
lastname
document
address
age
```

Los campos `email` y `phone` son opcionales.

El campo `age` debe ser un número entero entre `1` y `100`.

Respuesta esperada:

```json
{
  "userid": "d6391fb8-10c5-4ce1-9772-17d4a22fed95",
  "name": "Carlos",
  "lastname": "Perez",
  "document": "111222333",
  "address": "San Jose",
  "age": 30,
  "email": "carlos@example.com",
  "phone": "8888-8888",
  "createdat": "2026-09-25T02:38:37.164Z",
  "updatedat": "2026-09-25T02:38:37.164Z",
  "deletedat": null
}
```

Los nombres de los campos llegan en minúscula (`userid`, `createdat`) porque las
columnas de `init.sql` no están entrecomilladas y PostgreSQL las normaliza.

---

### 4. Obtener un usuario específico

Este endpoint no requiere autenticación.

Reemplace `<UUID>` por el identificador del usuario:

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users/<UUID>" `
    -Method Get
```

Ejemplo:

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users/550e8400-e29b-41d4-a716-446655440000" `
    -Method Get
```

El identificador debe tener un formato UUID válido.

---

### 5. Actualizar un usuario

Este endpoint requiere:

* Token de autenticación.
* Rol `admin`.

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users/<UUID>" `
    -Method Put `
    -Headers $headers `
    -ContentType "application/json" `
    -Body '{"address":"Nueva direccion actualizada","age":31}'
```

No es necesario enviar todos los campos. Se pueden actualizar únicamente los campos que se desean modificar.

Por ejemplo, para actualizar nombre, correo y teléfono:

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users/<UUID>" `
    -Method Put `
    -Headers $headers `
    -ContentType "application/json" `
    -Body '{"name":"Carlos Antonio","email":"nuevo@example.com","phone":"8888-9999"}'
```

---

### 6. Eliminar un usuario

Este endpoint requiere:

* Token de autenticación.
* Rol `admin`.

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users/<UUID>" `
    -Method Delete `
    -Headers $headers
```

Si la eliminación se realiza correctamente, el servidor responde con:

```text
HTTP 204 No Content
```

---

### Resumen de autorización

| Método | Endpoint     | Autenticación | Rol requerido |
| ------ | ------------ | ------------- | ------------- |
| GET    | `/health`    | No            | —             |
| GET    | `/ready`     | No            | —             |
| GET    | `/users`     | No            | —             |
| GET    | `/users/:id` | No            | —             |
| POST   | `/users`     | Sí            | `admin`       |
| PUT    | `/users/:id` | Sí            | `admin`       |
| DELETE | `/users/:id` | Sí            | `admin`       |

### Ejemplo completo usando un token

El bloque de la sección **Autorización** ya deja definida la variable `$headers`.
Si se abrió una terminal nueva, se vuelve a ejecutar ese bloque para regenerar el
token y luego se usa `$headers` en cualquier operación protegida:

```powershell
Invoke-RestMethod `
    -Uri "http://localhost:8080/users" `
    -Method Post `
    -Headers $headers `
    -ContentType "application/json" `
    -Body '{"name":"Carlos","lastname":"Perez","document":"111222333","address":"San Jose","age":30}'
```

## Pruebas automatizadas

El proyecto incluye pruebas unitarias y de integración implementadas con Jest.

Las pruebas unitarias verifican lógica aislada del servicio sin depender de
PostgreSQL ni de Keycloak. Las pruebas de integración ejercitan la API contra
la pila real levantada mediante Docker Compose.

### Preparación

Antes de ejecutar las pruebas, se debe tener la pila de Docker Compose en
funcionamiento:

```bash
docker compose up -d
```

También se deben instalar las dependencias del proyecto:

```bash
npm install
```

Las variables necesarias se obtienen a partir del archivo .env. Para crear
este archivo se puede copiar .env.example:

```bash
cp .env.example .env
```

### Ejecucion de las pruebas



Desde el directorio "server" del proyecto:

Ejecutar todas las pruebas:

```bash
npm test
```

Ejecutar solamente las pruebas unitarias:

```bash
npm run test:unit
```

Ejecutar solamente las pruebas de integración:

```bash
npm run test:integration
```

Cobertura de las pruebas

Las pruebas automatizadas comprueban:

validación del formato UUID;
autorización según roles;
GET /health;
GET /ready y conexión real con PostgreSQL;
listado y filtrado de usuarios;
creación, consulta, actualización y eliminación de usuarios;
respuesta 400 ante entradas inválidas;
respuesta 404 ante recursos inexistentes;
respuesta 401 cuando falta un token válido;
respuesta 403 cuando el token es válido pero el usuario no posee el rol
requerido;
obtención y validación de tokens reales mediante Keycloak;
persistencia de los datos de PostgreSQL después de ejecutar
docker compose down y volver a levantar los contenedores.

La prueba de persistencia destruye y vuelve a crear los contenedores mediante
Docker Compose, pero no elimina el volumen de PostgreSQL. Pero esto hace que tarden
más que las otras pruebas

El client secret utilizado para las pruebas de autenticación no se almacena en
el repositorio. Las pruebas consultan dinámicamente a Keycloak para obtener la
configuración necesaria.


## Uso de inteligencia artificial

- Se usaron herramientas de inteligencia artificial como apoyo durante el desarrollo de las
pruebas automatizadas con Jest, para comprender y estructucturar, ademas de ayudar con
analisis de errores durante su ejecucion y la interaccion que las pruebas tienen con
PostgreSQL, Docker Compose y Keycloak. El código sugerido fue revisado y adaptado al proyecto por los integrantes del
grupo. Todas las pruebas fueron ejecutadas manualmente en el entorno local y se
verificó su comportamiento contra los servicios reales de Docker Compose,
PostgreSQL y Keycloak.

- Se usaron herramientas de inteligencia artificial como apoyo para la escritura correcta y estructurada del README.MD

Las decisiones finales de implementación, la adaptación al código existente y
la validación de los resultados fueron realizadas por el grupo.
