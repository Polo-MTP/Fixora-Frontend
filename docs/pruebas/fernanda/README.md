# Tickets y documentación de Fernanda

Responsable: María Fernanda De la Cruz González, [Ferydlc](https://github.com/Ferydlc). Corte: 7 de diciembre de 2026, America/Mexico_City.

Se reúnen las entregas de frontend de esta participación. La landing, el diseño posterior del login, los pasos de locales y empleados, la resolución administrativa de solicitudes, los avisos, los pagos y la bandeja completa de soporte corresponden a otras entregas del equipo. Se conservó su contenido en el README general.

## Tickets y entregas

| Sprint | Ticket o entrega | Trabajo realizado | Ruta web | PR y estado |
| --- | --- | --- | --- | --- |
| 1 | Base de sesión, identificador utilizado FRONTENDAN-123 | Rutas públicas y protegidas, guards por rol, interceptor, renovación compartida de tokens y proxy local. Incluyó un login mínimo para comprobar el flujo. | `/inicio`, rutas por rol, `/sin-permiso`, `/error` | [#5](https://github.com/Polo-MTP/Fixora-Frontend/pull/5), integrado |
| 2 | FRONTENDAN-4 | Vista informativa, datos del encargado y negocio, validaciones y borrador sin contraseñas. | `/registro-proveedor` | [#8](https://github.com/Polo-MTP/Fixora-Frontend/pull/8), integrado |
| 2 | FRONTENDAN-5 | Documentos según el tipo de proveedor, selección de evidencia, vista previa y estado. Corrección de carga asíncrona, espera máxima y reintento. | `/registro-proveedor`, Documentos requeridos | [#9](https://github.com/Polo-MTP/Fixora-Frontend/pull/9) y [#13](https://github.com/Polo-MTP/Fixora-Frontend/pull/13), integrados |
| 3 | FRONTENDAN-9 | Estado de la solicitud propia, comentarios y reenvío de documentos rechazados u obligatorios faltantes. | `/estado-solicitud` | [#14](https://github.com/Polo-MTP/Fixora-Frontend/pull/14), integrado |
| 3 | FRONTENDAN-11 | Formulario de alta de Administrador y Soporte, sujeto al permiso del administrador principal. | `/administrador/equipo` | [#15](https://github.com/Polo-MTP/Fixora-Frontend/pull/15), integrado |
| 3 | FRONTENDAN-12 | Crear, editar, ordenar, activar y desactivar categorías, con clave de ícono. | `/administrador/categorias` | [#16](https://github.com/Polo-MTP/Fixora-Frontend/pull/16), integrado |
| 4 | FRONTENDAN-13 | Consulta de usuarios con búsqueda, filtros, paginación local e identificadores grandes como texto. Activar y suspender sigue pendiente. | `/administrador/usuarios`, solo en la rama del PR | [#17](https://github.com/Polo-MTP/Fixora-Frontend/pull/17), borrador parcial |
| 5 | FRONTENDAN-16 | Porcentaje vigente, historial y cambio inmediato con confirmación. Fecha futura pendiente. | `/administrador/comisiones`, solo en la rama del PR | [#18](https://github.com/Polo-MTP/Fixora-Frontend/pull/18), borrador parcial |
| 6 | FRONTENDAN-19 | Consulta, aplicación y retiro de sanciones y marcas ligadas a reportes; filtros, vencimiento y confirmaciones. | `/administrador/sanciones`, `/soporte/sanciones` | [#29](https://github.com/Polo-MTP/Fixora-Frontend/pull/29), integrado |
| 6 | FRONTENDAN-20 | Conexión del dashboard con estadísticas, periodo, carga, errores y reintento. Se conservaron los avisos existentes. | `/administrador` | [#30](https://github.com/Polo-MTP/Fixora-Frontend/pull/30), integrado |

Son nueve PR integrados y dos borradores. Integrado significa aceptado en `develop`; no demuestra por sí solo un despliegue ni una prueba con datos reales.

## Documentos

- [Manual complementario de las funciones de Fernanda](MANUAL_DE_USUARIO_FERNANDA.md).
- [Casos de prueba y evidencia gráfica automatizada](CASOS_DE_PRUEBA_FERNANDA.md).
- [Pruebas de seguridad, resultados y pendientes](PRUEBAS_DE_SEGURIDAD_FERNANDA.md).
- [Resultado JUnit de la ejecución actual](../evidencias/frontend-2026-12-07.junit.xml).

El [manual compartido de Google](https://docs.google.com/document/d/1tnSo3c4K-PeFd84Nbrwilcb8QQpS-LNSRlhwQBEQ21Y/edit) ya incluye los apartados de Fernanda. Se conservaron los párrafos originales de Juan y su formato; se amplió el alcance y se añadieron las secciones 12 a 18. A petición de Fernanda, se retiraron las indicaciones de insertar capturas. El manual no contiene imágenes: las capturas pertenecen al documento de casos de prueba. Se verificó el guardado en Drive y se exportó la versión final a PDF y Word.

## Revisión del backend y PR pendientes

Se hizo `pull --ff-only` antes de esta revisión. Versiones consultadas: frontend `0ae063f` (`develop`), API `b8a5f7a` (`develop`) y documentación `01d5f92` (`main`). No se modificó el backend.

| Pendiente | Contrato encontrado | Qué sigue faltando |
| --- | --- | --- |
| PR #17, usuarios | `GET /api/users` y `GET /api/users/:id`; solo devuelven `UniqueID`, `email`, `role_id` y `state`. | Operación para activar/suspender globalmente una cuenta y nombre de rol o catálogo consultable. No se deducen roles a partir de IDs de semillas. |
| PR #18, porcentaje | `GET` y `PUT /api/admin/commission-settings`. El PUT permite únicamente `percentage`. | Recibir y validar una fecha de vigencia futura. Actualmente `effective_from` se fija con la hora del servidor y los campos extra se rechazan. |
| Pregunta secreta | No se encontró ruta ni contrato en los módulos de autenticación y cuenta ni en OpenAPI. | Contrato de configuración/verificación y sus reglas. No se presenta como factor implementado. |
| Listar y cerrar otras sesiones | Existe `POST /api/auth/logout` para la sesión actual; existen registros internos de sesiones. | Rutas para listar las sesiones de la cuenta y revocar una sesión seleccionada. Tener tabla de sesiones no equivale a disponer de esas funciones. |

Fuentes de la revisión: [rutas de usuarios](https://github.com/Polo-MTP/Fixora-Api/blob/b8a5f7a/src/routes/user.routes.ts), [consulta de usuarios](https://github.com/Polo-MTP/Fixora-Api/blob/b8a5f7a/src/repositories/user.repository.ts), [reglas de comisión](https://github.com/Polo-MTP/Fixora-Api/blob/b8a5f7a/src/services/admin-income.service.ts), [autenticación](https://github.com/Polo-MTP/Fixora-Api/blob/b8a5f7a/src/routes/auth.routes.ts) y [cuenta](https://github.com/Polo-MTP/Fixora-Api/blob/b8a5f7a/src/routes/account.routes.ts).

## Contratos utilizados en las entregas integradas

| Función | Endpoints |
| --- | --- |
| Sesión | `GET /api/me`, `POST /api/auth/refresh`, `POST /api/auth/logout`; el login usa `POST /api/auth/login`. |
| Requisitos del registro | `GET /api/document-types?supplier_type=independiente` o `empresa`. |
| Solicitud propia | `GET /api/supplier-applications/me`, `PUT /api/supplier-applications/me/documents/:typeDocumentId` con `FormData` (`file`, `due_date` cuando corresponde). |
| Personal administrativo | `POST /api/admin/staff`. |
| Categorías | `GET /api/categories/admin/all`, `POST /api/categories`, `PATCH /api/categories/:id`, `DELETE /api/categories/:id` para desactivar. |
| Sanciones | `GET /api/reports/:id`, `GET /api/sanctions`, `POST /api/sanctions`, `POST /api/sanctions/:id/lift`. |
| Estadísticas | `GET /api/admin/dashboard` con `from` y `to` opcionales. |

## Verificación del 7 de diciembre

Se ejecutó la suite completa sobre el frontend recién actualizado, sin cambios de lógica: **96 pruebas en 22 archivos; 94 aprobadas y 2 fallidas; salida 1**. Se usó Node.js 24.22.3, Angular CLI 22 y Vitest con jsdom y respuestas HTTP simuladas. No fue una ejecución contra PostgreSQL, Redis o la API real.

Fallos encontrados en `develop`:

1. `registro-proveedor.spec.ts:287`: el caso de autoasignación espera el paso de empleados, pero se muestra el paso inicial. Es un caso de otro paso del asistente; no se considera resuelto por esta documentación.
2. `support-inbox.spec.ts:67`: el caso del enlace a sanciones toma el primer enlace de la tarjeta. Después de agregarse el enlace al detalle del reporte, ese primero apunta al detalle. La prueba falla por su selector; el resultado no demuestra por sí solo que el enlace específico a sanciones esté roto. Queda pendiente ajustar y repetir ese caso.

Se comprobaron visualmente las ocho funciones descritas en los casos: acceso por rol, encargado y negocio, selección de documentos, corrección de solicitud, alta de personal, categorías, sanciones y estadísticas. Las capturas muestran el frontend real servido en local, con cuentas ficticias y respuestas de una API simulada; no se conectó una base de datos real. Se conservan también los resúmenes gráficos del JUnit, separados de las capturas en `../evidencias/fernanda/interfaz/`. La integración con la API real sigue pendiente. No se reutiliza como actual el resultado histórico de 89/90 pruebas del 1 de diciembre.

Para repetir la ejecución, con un Node compatible en el PATH:

```powershell
pnpm.cmd exec ng test --watch=false --progress=false --reporters=junit --output-file=docs/pruebas/evidencias/frontend-2026-12-07.junit.xml
```

Un proceso con código de salida distinto de cero no se debe publicar como ejecución aprobada. No se ejecutó una nueva compilación de producción en esta revisión documental.
