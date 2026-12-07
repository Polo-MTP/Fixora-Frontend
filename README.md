# FrontendFixora

## Rutas y sesión

Requiere Node.js 22.22.3 o superior (o 24.15.0 o superior) y pnpm 10.27.0. Con la API local
en `http://localhost:3001`, ejecuta `pnpm install` y `pnpm start`. El servidor de
Angular reenvía `/api` a la API mediante `proxy.conf.json`. En un despliegue, el
servidor web debe reenviar `/api` a la API.

`/login` inicia sesión. `/inicio` requiere una sesión válida. Las rutas `/cliente`,
`/proveedor`, `/gerente`, `/empleado`, `/administrador` y `/soporte` requieren el
rol correspondiente. Los guards consultan `GET /api/me` para comprobar el rol
actual. El interceptor añade el Bearer a las llamadas `/api` y, si recibe 401,
renueva los tokens una vez mediante `POST /api/auth/refresh`. Un 403 no se renueva.
Los tokens se conservan en `sessionStorage` hasta cerrar la pestaña o salir.

Las claves de correo, JWT y base de datos son exclusivas del servidor y no deben
añadirse al proyecto Angular.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.0.6.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Commits

Los commits siguen Conventional Commits con el ID de la tarea de Plane:

```txt
<tipo>(<ámbito>): <descripción> (FRONTENDAN-XX)
```

El hook `.githooks/commit-msg` rechaza los mensajes que no cumplen el formato. Se activa solo con `pnpm install`; para activarlo a mano:

```bash
git config core.hooksPath .githooks
```

Cada pull request pasa además por el workflow `Conventional Commits`, que revisa el nombre de la rama, el título del PR y los commits.

## Landing pública

La ruta `/` muestra la landing pública de Fixora. Incluye la presentación del
servicio, las categorías principales y una explicación del flujo para solicitar
ayuda.

Los botones “Quiero ser proveedor” llevan a `/registro-proveedor`, el punto de
entrada al registro de proveedores.

## Pruebas unitarias

En PowerShell, ejecuta todas las pruebas unitarias sin modo interactivo:

```powershell
pnpm.cmd test --watch=false
```

## Login web — FRONTENDAN-3
La ruta /login envía el correo y la contraseña a POST /api/auth/login.
Durante la solicitud, el formulario muestra el estado de carga y presenta los
errores de autenticación que devuelve la API.

Cuando el login es exitoso, el Frontend conserva los tokens en sessionStorage
y redirige según el rol, por ejemplo, a /administrador o /soporte. Solo
conserva un returnUrl cuando corresponde al rol autenticado o a la ruta
general /inicio.

Para un proveedor cuyo estado sea POR_APROBAR, el Backend responde con un
login exitoso y tokens con alcance limitado supplier_application. El Frontend
conserva esa sesión y redirige a /estado-solicitud. El acceso limitado lo
controla el Backend; no habilita las demás rutas protegidas.

/estado-solicitud es provisional. La vista detallada del estado y el reenvío
de documentos corresponden al Sprint 3.

El tipo de respuesta del login reserva la variante
nextStep: "third-factor" con un challengeId. El Frontend conserva ese
identificador como punto de extensión; el desafío todavía no está implementado
y la API actual no devuelve esa variante.

## Panel de administración — FRONTENDAN-7
La ruta /administrador muestra el dashboard visual de administración. Sus
métricas y ejemplos son ilustrativos; no representan datos consultados a la API.

La bandeja de verificaciones está en /administrador/verificaciones y el
desglose de una solicitud en
/administrador/verificaciones/:id. Ambas rutas requieren el rol
administrador.

La bandeja consulta GET /api/admin/supplier-applications y permite filtrar
por estado y buscar solicitudes. La API actual admite estado, búsqueda,
paginación y límite; los filtros por tipo y fecha quedan pendientes de soporte
en la API.

El desglose consulta la solicitud y permite obtener una URL temporal para
previsualizar documentos, revisar documentos y enviar la resolución de la
solicitud mediante los endpoints de administración de la API.

## Locales en el registro de proveedores (FRONTENDAN-6)

En `/registro-proveedor`, el paso **Locales** aparece después de **Datos del
negocio** y antes de **Documentos requeridos**. Un proveedor independiente
registra un local. La opción **Con sucursales** permite agregar y quitar locales,
con un mínimo de uno.

Cada local tiene una dirección capturada a mano y un punto independiente en el
mapa de Leaflet. El punto se selecciona con un clic o con **Marcar el centro del
mapa**. El marcador indica la ubicación seleccionada. Las coordenadas se
conservan en el borrador de sesión y se incluyen en los datos del local.

Para continuar, cada local necesita una dirección completa, un punto en el mapa,
al menos un horario válido y una categoría activa con precio base mayor a cero.
El catálogo se obtiene mediante `GET /api/categories`. Una categoría puede tener
precios distintos en locales diferentes.

`provider-branches.ts` valida los datos y prepara el arreglo `branches` de
`POST /api/supplier-applications`. El envío final de la solicitud y la
persistencia de los locales en Backend están pendientes de integración.

Las pruebas unitarias cubren las validaciones de locales, el armado de
`branches`, el límite para proveedores independientes y el avance a Documentos.

## Empleados y confirmación del registro (FRONTENDAN-8)

En `/registro-proveedor`, **Empleados (opcional)** aparece después de **Locales**
y antes de **Documentos requeridos**. El proveedor puede omitir el paso o agregar
personas con rol Empleado o Gerente a cada sucursal. El asistente valida los
datos de cada persona y evita repetir correos entre sucursales o usar el correo
del proveedor para una cuenta adicional. Las contraseñas de empleados permanecen
en memoria durante el registro.

El Frontend prepara los empleados en `branches[].employees` para el envío.
La pantalla **Recibimos tu solicitud** está preparada para mostrar el folio
cuando `POST /api/supplier-applications` confirme el alta.

### Pruebas unitarias

Desde la carpeta del Frontend, en PowerShell:

```powershell
pnpm.cmd test --watch=false
```

Las pruebas del asistente cubren el avance sin empleados, la separación del
personal por sucursal, el rechazo de correos duplicados y el estado temporal
de la casilla de autoasignación.

## Desglose y resolución de solicitudes (FRONTENDAN-10)

En **Administración → Verificaciones → Ver desglose**, la ruta
`/administrador/verificaciones/:id` permite revisar una solicitud de proveedor.
La sección plegable **Datos de la solicitud** muestra la información del
encargado, el negocio, los locales y sus empleados que devuelve API-13.

El visor usa un enlace temporal para abrir el documento seleccionado. El
administrador puede revisar cada archivo y guardar un comentario por separado.
Los indicadores de **Declarado vs. documento** se marcan manualmente y se
reinician al cambiar de archivo. La API guarda el resultado y el comentario
del documento completo.

Mientras la solicitud esté pendiente, se puede **Pedir corrección** con una
nota para el proveedor. **Aprobar** y **Rechazar** se habilitan cuando
`documents_pending` llega a `0`. Ese contador incluye documentos obligatorios
faltantes y archivos adjuntos sin aprobar. El rechazo final requiere un motivo.

### Verificación

```powershell
pnpm.cmd test --watch=false
```

Las pruebas unitarias cubren la carga del desglose, la selección de documentos,
la separación de comentarios y las reglas de resolución. Para comprobar el
flujo con la API local, abre una solicitud con archivos guardados, verifica
que se puedan previsualizar y comprueba cómo cambian las acciones después de
aprobar los documentos.

## Avisos de solicitudes nuevas (FRONTENDAN-14)

En `/administrador`, la campana abre el panel **Avisos de proveedores**. El
indicador muestra cuántos avisos de solicitudes nuevas siguen sin leer. La lista
muestra hasta los 20 más recientes, incluidos los ya leídos.

El contador se actualiza cada 30 segundos mientras el dashboard está abierto.
La lista se actualiza al abrir el panel y mientras permanece abierto. El botón
**Actualizar** vuelve a consultar ambos. Al seleccionar un aviso sin leer,
el sistema lo marca como leído y abre el desglose de la solicitud.

### Integración con API-25

- `GET /api/me/notifications` consulta los avisos de la cuenta autenticada.
  Angular filtra por `nueva_solicitud_proveedor` y recorre las páginas de avisos
  sin leer para calcular el contador.
- `POST /api/me/notifications/:id/read` marca el aviso seleccionado como leído.
- El `entity_id` del aviso identifica el expediente que se abre en
  `/administrador/verificaciones/:id`.

Los avisos de reportes se incorporan con la bandeja de soporte en Sprint 6.

### Verificación

```powershell
pnpm.cmd test --watch=false
```

## Pagos y comisiones de la plataforma (FRONTENDAN-15)

En **Administración → Pagos y comisiones**, la ruta
`/administrador/pagos-comisiones` muestra los pagos confirmados por servicio.
Cada fila indica el servicio, el pago, la sucursal, la fecha, los importes
bruto y neto, la comisión y los estados de liquidación y comisión.

Se puede filtrar por periodo, proveedor y estado de comisión. El periodo usa
la fecha del registro de ingreso en UTC y el filtro incluye el día final.
Los totales corresponden al conjunto filtrado, incluidas las demás páginas.

### Integración con API-38

La vista consulta `GET /api/admin/income`. Al seleccionar un proveedor, Angular
obtiene los locales de su expediente aprobado mediante la API de
Verificaciones. Consulta los ingresos de cada local, combina los resultados
y pagina el conjunto. Si un proveedor tiene negocios en expedientes
separados, cada expediente aparece como una opción.

La tarjeta **Comisión pendiente** incluye los pagos en efectivo cuya comisión
sigue pendiente y puede incluir transferencias. El listado de ingresos no
expone el medio de pago por fila.

### Verificación

```powershell
pnpm.cmd test --watch=false
```

Las pruebas unitarias simulan las respuestas de las API y cubren los filtros,
la combinación de locales, los totales, la paginación y los errores de consulta.

Para verificar la integración local, selecciona un expediente con al menos dos
locales y pagos confirmados. Aplica un periodo y verifica que la tabla solo
incluya pagos de esos locales. Con más de 20 resultados, cambia de página y
comprueba que los totales se mantengan. Para probar la comisión en efectivo,
usa un pago de prueba cuyo medio y estado ya conozcas.

## Tablero de estadísticas (FRONTENDAN-20)

En `/administrador`, el resumen consulta `GET /api/admin/dashboard` y conserva los avisos de solicitudes de proveedor. Los filtros `from` y `to` son fechas inclusivas en `America/Mexico_City`; sin fechas, la API usa los últimos 30 días. Con una sola fecha se completa un periodo de 30 días y el máximo es de 366 días.

El tablero distingue las métricas del periodo (servicios creados por estado actual, emergencias, solicitudes recibidas, reportes creados y comisiones de los pagos) de las métricas actuales globales (proveedores por revisar, documentos pendientes, reportes abiertos y comisiones por cobrar de cualquier fecha). Los importes se muestran en MXN. Se retiraron las cifras y los gráficos ilustrativos; los estados sin servicios aparecen en cero.

Hay estados de carga y error con reintento. Al fallar una actualización se ocultan las cifras anteriores para no presentarlas como actuales. Las pruebas cubren el contrato de consulta, fechas, actualización asíncrona, ausencia de servicios y errores. Para contrastar con una API local, compara el mismo `from` y `to` con la respuesta de `/api/admin/dashboard`; el pendiente global puede superar al del periodo.

## Bandeja de reportes de soporte (FRONTENDAN-17)

En `/soporte`, el personal de Soporte puede consultar los reportes y usar **Tomar reporte** para asignárselos. En **Administración → Reportes de soporte** (`/administrador/reportes-soporte`), el administrador puede asignar un reporte abierto ingresando el ID de una cuenta activa de Soporte.

La bandeja permite filtrar por estado, prioridad y categoría, además de buscar por folio. Al aplicar filtros, la consulta vuelve a la primera página. **Limpiar** restablece los filtros y **Actualizar** vuelve a consultar la página actual.

### Integración con API-40 y API-41

- `GET /api/support/inbox` consulta los reportes con `type=reporte`, filtros y paginación.
- `POST /api/support/inbox/:id/assign` recibe `{}` cuando Soporte toma un reporte y `{"assigned_to":"12"}` cuando Administración lo asigna a la cuenta con ID `12`.
- Mientras la bandeja está abierta, Angular busca cada 30 segundos reportes creados desde la apertura. Esta consulta es independiente de los filtros de la tabla. Al seleccionar un aviso, la bandeja limpia los filtros y busca el folio correspondiente. Los avisos revisados se recuerdan durante esa visita a la bandeja.

El campo visual «Folio» se transforma en el parámetro `q` que define
la API. Puede recibir el folio completo o una parte inicial del folio.
Los filtros de estado, prioridad y categoría se envían como parámetros
independientes.

### Verificación

```powershell
pnpm.cmd test --watch=false --include=src/app/pages/support/support-inbox.spec.ts
```

Las pruebas cubren los parámetros de consulta, la autoasignación, la validación y el envío del ID al asignar desde Administración, y la búsqueda por folio al abrir un aviso.

Para verificar la integración local, usa una cuenta de Administración, una cuenta activa de Soporte y tres reportes de prueba. Toma el primero como Soporte y asigna el segundo como Administrador. Para el tercero, deja la bandeja abierta con un filtro que lo excluya y después créalo mediante `POST /api/reports`, con una cuenta participante en un servicio que ya tenga técnico asignado. Espera el siguiente ciclo de 30 segundos y comprueba que al abrir el aviso aparezca el reporte en la tabla.

## Detalle del servicio e historial auditable (FRONTENDAN-18)

Desde la bandeja de reportes, **Ver detalle** abre el caso en `/soporte/reportes/:reportId` para Soporte o `/administrador/reportes-soporte/:reportId` para Administración. **Volver a la bandeja** regresa al panel correspondiente.

El detalle muestra el estado y la prioridad del reporte, su responsable, las evidencias adjuntas y la bitácora. Cuando el reporte tiene un servicio asociado, también muestra los participantes, los tiempos de atención, los puntos de ubicación con coordenadas y distancias, y la línea de tiempo. En ella aparecen los cambios de estado, los motivos de cancelación, los mensajes de chat, los pagos y las evidencias que devuelve la API.

### Integración con API-40 y API-41

- `GET /api/reports/:id` carga el reporte, sus evidencias y la bitácora.
- `GET /api/support/service-requests/:id/timeline` consulta el historial usando el ID del servicio asociado.
- `POST /api/reports/:id/comments` registra un comentario. **Nota interna** está marcada por defecto y limita su visibilidad al personal autorizado.
- `POST /api/reports/:id/status` permite pasar un reporte pendiente a revisión o rechazar un reporte abierto con un motivo.
- `POST /api/support/inbox/:id/resolve` resuelve un reporte abierto con un tipo de resolución y un motivo.

La acción **Escalar al Administrador** aparece deshabilitada y queda pendiente de integración con la API.

### Verificación

```powershell
pnpm.cmd test --watch=false --include=src/app/pages/support/support-case.spec.ts
```

Las pruebas simulan las respuestas HTTP y cubren la carga del reporte y su historial, el reintento del historial, las notas internas, el paso a revisión, la resolución y el rechazo.

Para verificar la integración local, abre un reporte vinculado a un servicio con actividad desde los paneles de Soporte y Administración. Revisa los eventos disponibles y abre una evidencia. Guarda una nota interna, pasa el reporte a revisión y resuélvelo con **Sin sanción** y un motivo de prueba. Recarga y comprueba que la decisión y la bitácora se mantengan. Usa un segundo reporte abierto para probar el rechazo con motivo.
## Sanciones y marcas (FRONTENDAN-19)

- Administración: `/administrador/sanciones`. Soporte: `/soporte/sanciones`.
- La acción **Sanciones** de la bandeja abre la pantalla con el ID del reporte. También puede consultarse un ID manualmente; `GET /api/reports/:id` identifica al usuario señalado antes de confirmar.
- `GET /api/sanctions` consulta por usuario, tipo y estado, con paginación de 20 registros. Por defecto se muestran las vigentes.
- `POST /api/sanctions` envía el reporte, el usuario señalado, el tipo, el motivo y, cuando corresponda, `ends_at` en UTC. La restricción temporal requiere una fecha futura de hasta 365 días; las marcas pueden no vencer.
- `POST /api/sanctions/:id/lift` retira una sanción vigente con un motivo. Aplicar y retirar requieren confirmación y motivos de 5 a 1000 caracteres. Los errores de permisos, duplicidad, vencimiento y discrepancia del reporte se muestran desde la API.

La restricción temporal impide nuevas solicitudes del cliente; las marcas son avisos de reputación, no cambios del estado global de la cuenta. Las fechas se muestran y capturan en hora local. El servidor conserva la autoridad sobre permisos y vigencia.

Para probar con datos locales de prueba, abre un reporte con usuario señalado, aplica una marca, comprueba el filtro **Vigente** y retírala con motivo. Luego comprueba el filtro **Retirada**. No se modifican datos reales en las pruebas unitarias.

## Entregas de Fernanda y documentación de pruebas

El [registro de tickets de María Fernanda De la Cruz González](docs/pruebas/fernanda/README.md) reúne únicamente sus entregas desde Ferydlc: base de sesión del PR #5, FRONTENDAN-4, 5, 9, 11, 12, 13, 16, 19 y 20. Incluye las rutas, los contratos utilizados y el estado de cada PR al 7 de diciembre de 2026.

Las entregas integradas cuentan con una [guía de usuario complementaria](docs/pruebas/fernanda/MANUAL_DE_USUARIO_FERNANDA.md), [casos de prueba con capturas reales de la interfaz](docs/pruebas/fernanda/CASOS_DE_PRUEBA_FERNANDA.md) y un [documento de pruebas de seguridad](docs/pruebas/fernanda/PRUEBAS_DE_SEGURIDAD_FERNANDA.md). Las capturas utilizan datos ficticios y respuestas locales simuladas; no sustituyen una prueba integrada con la API real. El [manual compartido](https://docs.google.com/document/d/1tnSo3c4K-PeFd84Nbrwilcb8QQpS-LNSRlhwQBEQ21Y/edit) ya incluye los apartados de Fernanda y se mantiene sin imágenes.

La vista de `/estado-solicitud` ya consulta el estado y permite reenviar los documentos observados (PR #14). El resumen de `/administrador` ya obtiene sus cifras de la API (PR #30). Estas entregas posteriores actualizan las descripciones iniciales de las secciones anteriores.

Los PR #17 y #18 continúan como borradores: faltan, respectivamente, la activación y suspensión global de cuentas con identificación de roles, y la programación de una fecha de vigencia futura. La revisión del backend actualizado sigue confirmando esas dependencias. Las rutas de esos dos PR no forman parte de `develop`.

## Seguridad del portal web y recuperación de contraseña

### Sesiones, guards y expiración

- `/login` está protegido por `guestGuard`: si existe una sesión válida (`GET /api/me`), redirige automáticamente al área correspondiente del rol (o a `/estado-solicitud` para proveedores `POR_APROBAR`) para impedir volver al formulario de acceso sin cerrar sesión.
- `authGuard` y `roleGuard` protegen las rutas privadas validando la sesión contra `GET /api/me`. Ante `401` o `403`, limpian `sessionStorage` y redirigen a `/login` conservando `returnUrl`.
- `sessionInterceptor` adjunta `Authorization: Bearer <accessToken>` únicamente en llamadas a `/api/*` fuera de `/api/auth/*`. Ante un `401`, intenta renovar una sola vez mediante `POST /api/auth/refresh`; si la renovación falla o el reintento vuelve a devolver `401`, limpia `sessionStorage` y redirige a `/login?expired=1` usando `replaceUrl: true`.
- El cierre de sesión envía `POST /api/auth/logout` con `{ refreshToken }`, limpia `sessionStorage` incluso si la API falla y navega a `/login` con `replaceUrl: true` para impedir regresar a páginas protegidas con el botón Atrás.

### Recuperación de contraseña por código

- `/recuperar-contrasena` valida el correo y envía `POST /api/auth/forgot-password` con `{ email }`. Muestra siempre un mensaje genérico sin revelar si el correo existe y ofrece reenvío con contador de 60 segundos usando el mismo endpoint documentado.
- `/restablecer-contrasena` solicita correo, código numérico de 6 dígitos, nueva contraseña y confirmación, y envía `POST /api/auth/reset-password` con `{ email, code, newPassword }`. Maneja mensajes específicos para código expirado, incorrecto o límite de intentos excedido, y limpia los campos sensibles al finalizar.
- No se almacenan contraseñas ni códigos en `localStorage`, no se usa `[innerHTML]` con entrada del usuario y el Frontend no incluye `RESEND_API_KEY` ni `RESEND_FROM_EMAIL` (Resend se consume exclusivamente desde Backend).

### MFA en registro de proveedores (temporalmente omitido)

- El registro web corresponde únicamente a proveedores (`/registro-proveedor`) y envía la solicitud directamente a `POST /api/supplier-applications`. Al recibir respuesta exitosa, muestra la pantalla de confirmación con el folio de solicitud y enlace a `/estado-solicitud`, sin solicitar código MFA por correo.
- El MFA por correo para el registro de proveedores está **temporalmente omitido** porque el Backend aún no publica endpoints específicos para proveedores.
- No se llaman `/api/auth/verify-email` ni `/api/auth/resend-verification`, no existen endpoints simulados y no se utilizan `RESEND_API_KEY` ni `RESEND_FROM_EMAIL` en Angular.
- La recuperación de contraseña mediante `POST /api/auth/forgot-password` y `POST /api/auth/reset-password` permanece activa e intacta.
