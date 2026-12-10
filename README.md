# BarberApp — Backend

## 1. Descripción del proyecto

BarberApp es una plataforma de reservas para barberías que permite a cada negocio administrar sus servicios, barberos, horarios y citas.

Cada barbería tiene su propia identidad pública mediante un `slug`, que permite consultar su información y disponibilidad desde una página de reservas.

El objetivo es construir un sistema multi-barbería, donde cada negocio administre sus propios recursos y reservas.

## 2. Tecnologías utilizadas

- **Backend:** NestJS 12.
- **ORM:** Prisma 7.9.1.
- **Base de datos:** PostgreSQL 17.
- **Entorno de desarrollo:** Docker y Docker Compose.
- **Adaptador de base de datos:** `@prisma/adapter-pg`.
- **Fechas y zonas horarias:** `date-fns-tz`.
- **Zona horaria de referencia:** `America/Bogota`.
- **Almacenamiento de fechas:** UTC mediante columnas `Timestamptz(3)` cuando corresponde.

### Configuración horaria

Se configuró el adaptador de Prisma con:

`new PrismaPg({ connectionString, options: '-c timezone=UTC' })`

Esto permite mantener una interpretación consistente de los instantes almacenados en PostgreSQL y evitar desplazamientos inesperados entre la base de datos y la aplicación.

La conversión entre la hora local de cada barbería y UTC se realiza mediante `date-fns-tz`.

## 3. Módulos del backend

- Barberías.
- Servicios.
- Barberos.
- Disponibilidad.
- Citas (pendiente de implementación).

## 4. Barberías de prueba

### GianBarber

- ID: `d13c570c-cc89-441c-909d-b3f5b0d3795b`
- Slug: `gianbarber`

### Barbería Latinos

- ID: `97547066-6b7c-4cf0-81f1-b4fbd6c50a79`
- Slug: `barberia-latinos`

### Servicios de Barbería Latinos

| Servicio | Precio | Duración |
|---|---:|---:|
| Corte | $25.000 | 30 minutos |
| Corte y barba | $30.000 | 45 minutos |
| Corte, barba y cejas | $35.000 | 60 minutos |

### Barberos de prueba

| Barbero | ID |
|---|---|
| Juan | `290cc893-2a46-4d22-8708-c9f66ec1a95e` |
| Pacho | `2265f1a0-2a56-4733-95dd-af85022a8d31` |
| Pepe | `d600ee55-ad34-42bc-b492-16a672e077c4` |
| Pepito | `bcd332af-dae9-4d80-9d2f-2f76ab112002` |

Servicio Corte:
`68916a97-d5ef-4d60-a7f0-9a842c41347d`

## 5. Endpoints implementados

Los siguientes endpoints públicos están implementados y han sido probados:

| Método | Endpoint | Función |
|---|---|---|
| GET | `/public/barberias/:slug` | Consultar información pública de una barbería. |
| GET | `/public/barberias/:slug/servicios` | Consultar servicios activos de la barbería. |
| GET | `/public/barberias/:slug/barberos` | Consultar barberos disponibles para la barbería. |
| GET | `/public/barberias/:slug/disponibilidad` | Consultar horarios disponibles según servicio, fecha y modalidad de asignación. |

**Nota:** Los endpoints anteriores corresponden a las rutas implementadas y probadas. Los contratos completos de parámetros y respuestas deben mantenerse documentados junto a sus DTO y controladores.

## 6. Motor de disponibilidad

El motor de disponibilidad es la funcionalidad que estamos terminando antes de comenzar el módulo de citas.

Su responsabilidad es determinar qué horarios puede reservar un cliente, teniendo en cuenta los horarios laborales, los servicios, los barberos, los bloqueos, las citas existentes y los cierres de la barbería.

### 6.1. Modos de asignación

Se implementaron dos modalidades:

**CUALQUIER_DISPONIBLE**

El cliente no selecciona un barbero específico. El sistema devuelve los horarios y los profesionales que pueden atender en cada uno.

**BARBERO_ELEGIDO**

El cliente selecciona un barbero. El sistema devuelve únicamente los horarios disponibles de ese profesional.

### 6.2. Horarios habituales

El motor consulta los horarios configurados para cada barbero y el día de la semana correspondiente.

### 6.3. Horarios especiales

El modelo permite definir horarios especiales para fechas específicas.

La lógica contempla utilizar el horario especial correspondiente cuando existe, en lugar del horario habitual.

Pendiente: completar las pruebas de sus diferentes escenarios y excepciones.

### 6.4. Bloqueos individuales

Se contemplan bloqueos asociados a un barbero y una barbería.

Tipos disponibles:

- `DESCANSO`
- `VACACIONES`
- `PERMISO`
- `PERSONAL`
- `OTRO`

Se validó un bloqueo individual para Juan:

- Fecha: 09/12/2026.
- Horario: 08:00 a. m. – 09:00 a. m.
- Tipo: `PERSONAL`.

**Resultado comprobado:**

- Juan no aparece disponible en los horarios que se cruzan con su bloqueo.
- Los demás barberos siguen apareciendo disponibles.
- Juan vuelve a aparecer disponible a partir de las 09:00 a. m.

### 6.5. Cierres generales de barbería

Se implementó la consulta de cierres generales mediante el modelo `BloqueoBarberia`.

Estos cierres afectan a todos los barberos de la barbería.

Se realizó una prueba en Barbería Latinos:

- Fecha: 10/12/2026.
- Horario: 11:00 a. m. – 12:00 p. m.
- Tipo: `PERSONAL`.
- Servicio: Corte, 30 minutos.
- Modalidad: `CUALQUIER_DISPONIBLE`.

**Resultado comprobado:**

- Ningún barbero aparece disponible durante el cierre.
- Los horarios anteriores al cierre permanecen disponibles.
- Los horarios posteriores permanecen disponibles.
- El horario 10:30 a. m. – 11:00 a. m. sigue disponible porque termina exactamente al comenzar el cierre.
- Los horarios que se cruzan con el cierre son descartados.

La prueba fue satisfactoria y se retiraron los `console.log` temporales utilizados para depurarla.

### 6.6. Validación de horarios pasados

El motor evita ofrecer horarios cuya hora de inicio ya pasó, considerando la zona horaria de la barbería.

Esta validación fue probada.

### 6.7. Duración de los servicios

La duración del servicio determina cuánto tiempo debe reservarse para una atención.

El motor calcula la hora de finalización sumando la duración del servicio al instante de inicio.

Pendiente: completar pruebas específicas de duración y solapamientos con los diferentes intervalos.

### 6.8. Solapamientos

Se utiliza una comparación de intervalos semiabiertos:

`inicioCita < finOcupado && finCita > inicioOcupado`

Esto permite detectar cruces entre citas, bloqueos y cierres sin bloquear incorrectamente los horarios que terminan exactamente cuando comienza otro intervalo.

La regla ya fue validada con la prueba de cierre general.

## 7. Estado de las pruebas

| Prueba | Estado |
|---|---|
| Consulta de información pública | Completada |
| Consulta de servicios | Completada |
| Consulta de barberos | Completada |
| Modalidad CUALQUIER_DISPONIBLE | Completada |
| Modalidad BARBERO_ELEGIDO | Completada |
| Conversión de zona horaria UTC / Colombia | Corregida y comprobada |
| Exclusión de horarios pasados | Completada |
| Bloqueo individual | Completada |
| Cierre general de barbería | Completada |
| Horarios especiales: escenarios adicionales | Pendiente |
| Tipos de bloqueos individuales | Pendiente |
| Solapamientos entre diferentes ocupaciones | Pendiente |
| Duración de los servicios | Pendiente de pruebas específicas |
| Fechas y anticipación de reservas | Pendiente de pruebas completas |
| Asignación automática de barberos | Pendiente |
| Concurrencia y prevención de dobles reservas | Pendiente |
| Pruebas automatizadas del motor | Pendiente |

## 8. Próximas tareas: terminar disponibilidad

Se seguirá este orden:

1. Completar pruebas de horarios especiales.
2. Probar los diferentes tipos de bloqueos individuales.
3. Comprobar solapamientos entre bloqueos y citas.
4. Verificar las duraciones de servicios de 30, 45 y 60 minutos.
5. Completar validaciones de fechas, anticipación y reservas del mismo día.
6. Revisar la asignación automática de barberos.
7. Evaluar concurrencia y prevención de dobles reservas.
8. Crear pruebas automatizadas para los escenarios fundamentales.

No comenzaremos la implementación de citas hasta que las reglas esenciales de disponibilidad estén verificadas.

## 9. Módulo de citas: siguiente etapa

Una vez finalizado el motor de disponibilidad, comenzaremos el módulo de citas.

Funcionalidades previstas:

- Crear una cita.
- Seleccionar servicio.
- Seleccionar un barbero o cualquier profesional disponible.
- Validar