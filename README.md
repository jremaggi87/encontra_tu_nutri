# NutriMatch

App para conectar pacientes con nutricionistas, con backend en Node/Express + Supabase y frontend en React Native (Expo).

## Estado actual (funcionalidad implementada)

### Autenticación y perfiles
- Registro/login de pacientes y nutricionistas.
- Perfil con foto, datos personales, cobertura médica y ubicación.
- Perfil de nutricionista con especialidad, servicios ofrecidos y precio de consulta.

### Match y comunicación
- Invitaciones de match paciente -> nutricionista.
- Conversaciones y mensajes entre paciente/nutricionista.

### Disponibilidad y turnos
- Carga de disponibilidad por bloques.
- Plantillas semanales reutilizables.
- Edición de plantillas de disponibilidad.
- Reserva de turnos y reprogramación.

### Planes, recetas e historial clínico
- Gestión de planes nutricionales.
- Versionado de planes.
- Recetas por paciente.
- Registro clínico (diagnóstico, alergias, objetivos, notas).

### Insumos (mejorado)
- Alta/edición/eliminación de insumos.
- Campos adicionales: categoría, proveedor, vencimiento.
- Búsqueda y filtros (stock, vencimiento, categoría).
- Movimientos de stock:
  - rápidos (+1 / -1)
  - personalizados (entrada/salida con cantidad)
- Historial de movimientos por insumo.
- Exportación de insumos a PDF.
- Notificaciones automáticas por insumos próximos a vencer (con texto humano).

### Pagos
- Integración base con MercadoPago para preferencias de pago.

## Base de datos (Supabase)

Script principal:
- `nutricion-backend/SUPABASE_SETUP.sql`

Seed de ejemplo:
- `nutricion-backend/SUPABASE_SEED.sql`

## Estructura

- `nutricion-backend/`: API Express + TypeScript
- `nutricion-frontend/`: app Expo/React Native

## Backend (rápido)

1. Configurar variables en:
- `nutricion-backend/.env`

2. Instalar dependencias:
```bash
cd nutricion-backend
npm install
```

3. Desarrollo:
```bash
npm run dev
```

## Frontend (rápido)

1. Instalar dependencias:
```bash
cd nutricion-frontend
npm install
```

2. Levantar Expo:
```bash
npm start
```

## Endpoints destacados

- Disponibilidad:
  - `GET /nutritionists/:nutritionistId/availability`
  - `POST /nutritionists/:nutritionistId/availability`
  - `PATCH /nutritionists/:nutritionistId/availability/:slotId`

- Plantillas de disponibilidad:
  - `GET /nutritionists/:nutritionistId/availability-templates`
  - `POST /nutritionists/:nutritionistId/availability-templates`
  - `PATCH /nutritionists/:nutritionistId/availability-templates/:templateId`
  - `DELETE /nutritionists/:nutritionistId/availability-templates/:templateId`

- Insumos:
  - `GET /nutritionists/:nutritionistId/inventory`
  - `POST /nutritionists/:nutritionistId/inventory`
  - `PATCH /nutritionists/:nutritionistId/inventory/:itemId`
  - `DELETE /nutritionists/:nutritionistId/inventory/:itemId`
  - `POST /nutritionists/:nutritionistId/inventory/:itemId/movements`
  - `GET /nutritionists/:nutritionistId/inventory/:itemId/movements`

- Notificaciones:
  - `GET /notifications/:userId`

## Notas

- El proyecto está en evolución; este README resume lo que ya está implementado actualmente.
- Para aplicar cambios de esquema, ejecutar nuevamente `SUPABASE_SETUP.sql` en Supabase SQL Editor.
