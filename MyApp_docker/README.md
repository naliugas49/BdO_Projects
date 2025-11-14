# Project with Docker

## Ajustar codigo para dockerizar la aplicacion

### 1️⃣ Crea el proyecto React con Vite

Cambiar `locahost` por mongodb en el archivo `.env` dentro de `/server`

```bash
MONGODB_URI=mongodb://mongodb:27017/MyApp
PORT=3001
```


### 2️⃣ Crear archivo Dockerfile para el backend dentro de `/server`

Se copian las dependencias, el código y se define la imagen a usar

### 3️⃣ Crear archivo Dockerfile para el frontend dentro en la raiz del proyecto `.`

Se copian las dependencias, el código y se define la imagen a usar


### 4️⃣ Crear archivo docker-compose.yaml 

Se definen los 3 container MongoDB, y los otros definidos en los dockerfiles para el front y el back

