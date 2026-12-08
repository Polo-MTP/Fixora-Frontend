# Pruebas de seguridad del frontend web

Responsable de esta revisión: María Fernanda De la Cruz González. Fecha: 7 de diciembre de 2026. Frontend: `0ae063f`; API consultada: `b8a5f7a`.

## Alcance y resultado de la revisión

Se revisaron las funciones web de sesión, registro, solicitud propia, alta de personal, categorías, sanciones y estadísticas. Se ejecutó la suite existente de Angular con Vitest y jsdom. Las respuestas HTTP fueron simuladas: estos resultados verifican comportamiento del cliente, no demuestran que un servidor desplegado rechace ataques.

Resultado global: 96 pruebas, 94 aprobadas y dos fallidas. Las ocho comprobaciones de seguridad descritas a continuación cuentan con aserciones aprobadas en esa ejecución. No se declara una certificación de seguridad ni una prueba de penetración. No se ejecutaron ataques sobre producción, cambios de cuentas reales, escaneos de red ni la suite del backend.

Evidencia automatizada primaria: `../evidencias/frontend-2026-12-07.junit.xml`. El documento de casos funcionales incluye además capturas reales del navegador, obtenidas con datos ficticios y respuestas locales simuladas. Las imágenes no prueban seguridad del servidor. Los fallos globales se registran al final, aunque no correspondan a las ocho comprobaciones de seguridad aprobadas.

Se comprobó visualmente la redirección al login sin sesión y la pantalla Sin permiso al intentar abrir Administración con una cuenta ficticia de proveedor. También se recorrieron selección de documentos, reenvío de correcciones, alta de personal, categorías, sanciones y estadísticas. El recorrido no incluyó intentos de XSS, acceso a expedientes ajenos ni pruebas del despliegue.

## Condiciones para repetir las pruebas

Usar un entorno local o de pruebas autorizado, con datos ficticios, un Node compatible y las dependencias del lockfile. Para las verificaciones integradas se requieren cuentas separadas de administrador principal, administrador ordinario, soporte, proveedor pendiente y dos proveedores distintos. Conservar la versión de frontend y API, fecha, petición y resultado de cada caso; ocultar tokens, contraseñas y datos personales en toda evidencia publicada.

El README incluye el comando para generar JUnit. Un caso solo se marca aprobado si su resultado coincide con lo esperado y existe evidencia de esa ejecución. Revisado en código, pendiente y bloqueado son estados distintos de aprobado.

## Comprobaciones automatizadas ejecutadas

### SEG-W01. Acceso sin sesión

Procedimiento: ejecutar el guard de una ruta administrativa con almacenamiento vacío. Esperado: redirección a `/login` conservando el destino, sin abrir la ruta. Resultado: aprobado por `sends unauthenticated visitors to login with the destination`, en `session.guards.spec.ts`.

### SEG-W02. Rol local alterado

Procedimiento: guardar rol administrador en la sesión local y responder `/api/me` con cliente. Esperado: prevalece el rol consultado, se actualiza la sesión local y se muestra Sin permiso. Resultado: aprobado por `uses the current API role to allow or deny access`. No sustituye el rechazo del servidor frente a peticiones directas.

### SEG-W03. Destino del token

Procedimiento: llamar a `/api/me`, al login y a una URL externa desde el cliente HTTP. Esperado: solo la petición protegida de la API lleva Bearer. Resultado: aprobado por `only sends Bearer to protected API requests`, en `session.interceptor.spec.ts`. No se enviaron tokens reales al dominio externo: lo interceptó el controlador de pruebas.

### SEG-W04. Renovación concurrente

Procedimiento: responder 401 a dos peticiones simultáneas y completar la renovación. Esperado: una sola llamada de refresh y ambos reintentos con el nuevo access token. Resultado: aprobado por `shares one token rotation across simultaneous 401 responses and retries both requests`.

### SEG-W05. Respuesta de permisos insuficientes

Procedimiento: responder 403 a una petición protegida. Esperado: el interceptor no intenta renovar tokens ni confunde la falta de permisos con caducidad. Resultado: aprobado por `does not refresh on 403`.

### SEG-W06. Refresh rechazado

Procedimiento: responder 401 a la petición inicial y también a la renovación. Esperado: la sesión local se elimina. Resultado: aprobado por `clears the session when the refresh token is rejected`. La revocación en el servidor se comprueba en un caso integrado distinto.

### SEG-W07. Contraseña fuera del borrador

Procedimiento: guardar el avance del encargado y leer el JSON de la sesión. Esperado: no aparecen contraseña ni confirmación. Resultado: aprobado por `persists non-sensitive fields but never stores the password`, en `registro-proveedor.spec.ts`. El borrador sí contiene datos del formulario; no debe describirse como almacenamiento cifrado ni como contenido libre de datos personales.

### SEG-W08. Permiso para crear personal

Procedimiento: el servidor simulado rechaza el alta con 403 y se intenta enviar de nuevo. Esperado: se informa el error y el formulario bloquea nuevos envíos. Resultado: aprobado por `bloquea el formulario si el servidor deniega el permiso de administrador principal`, en `staff-create.spec.ts`. También aprobaron la limpieza de contraseña tras el alta y el límite de 72 bytes. Falta verificar el permiso real con dos cuentas administrativas distintas.

## Verificaciones integradas pendientes

### SEG-P01. Acceso a expedientes de otra cuenta

Con dos proveedores de prueba, intentar consultar o reemplazar un documento que pertenezca al otro. Repetir las peticiones directamente a la API sin depender del guard. Esperado: ninguna lectura o escritura ajena; respuesta de denegación definida por el contrato. Estado: pendiente de entorno integrado. El frontend no decide la propiedad del expediente.

### SEG-P02. Escape de contenido y exposición de tokens

Introducir texto de prueba con etiquetas HTML en nombres y comentarios y mostrarlo en las vistas asignadas. Esperado: se trata como texto y no se ejecuta código. Revisar también los mensajes de error. Estado: revisión estática parcial; ejecución en navegador pendiente. En estos módulos se emplea interpolación de Angular y no se encontró inserción explícita de HTML arbitrario; esa búsqueda no prueba la ausencia de XSS.

Los tokens actuales se guardan en `sessionStorage` y pueden ser leídos por JavaScript del mismo origen. Se registra como riesgo de diseño ante un posible XSS, no como una explotación demostrada. Se debe revisar con backend y despliegue la estrategia de sesión y la política de contenido. La [guía HTML5 de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#storage-apis) explica los límites del almacenamiento del navegador.

### SEG-P03. Archivos y vigencia

Probar evidencia de más de 15 MB, extensión permitida con contenido o MIME diferente, nombres inusuales y vigencia vencida cuando corresponda. Esperado: rechazo también en el servidor, sin guardar archivos no admitidos ni exponer rutas internas. Estado: el rechazo de TXT está aprobado en el cliente; inspección de contenido, tamaño real y almacenamiento del servidor pendientes. No abrir ni ejecutar archivos de prueba peligrosos.

### SEG-P04. Cierre e invalidación de sesión

Iniciar una sesión de prueba, cerrarla y comprobar que no se puede reutilizar su refresh token. Revisar el acceso posterior desde el navegador y la eliminación del almacenamiento local. Esperado: el servidor rechaza la credencial revocada y la interfaz pide iniciar sesión. Estado: la llamada a logout y la limpieza local se revisaron en código; la prueba integrada no se ejecutó. Esto no equivale a disponer de un listado de dispositivos o sesiones.

### SEG-P05. Autorización de operaciones administrativas

Con soporte y con administrador ordinario, intentar directamente el alta de personal reservada al administrador principal, las categorías y las estadísticas según sus permisos. Probar las sanciones con usuarios autorizados y no autorizados. Esperado: la API valida cada petición y evita cambios no permitidos. Estado: pendiente integrado. Los guards mejoran la navegación, pero la [autorización debe comprobarse en el servidor](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#verify-that-authorization-checks-are-performed-in-the-right-location).

### SEG-P06. Transporte, cabeceras y abuso

Revisar HTTPS del despliegue, política de contenido, protección de marcos, ausencia de secretos en el paquete, orígenes CORS y respuestas de límites de intentos. Confirmar que los mensajes de error no exponen trazas, SQL ni credenciales. Estado: pendiente de despliegue y ejecución coordinada con backend. Una prueba de Angular no confirma CORS, SQL parametrizado, límites de fuerza bruta ni las cabeceras del servidor web.

La API incluye documentos y pruebas propios en `docs/testing/`. Se consultaron como referencia; sus resultados históricos son trabajo del backend y no se atribuyen a Fernanda ni se presentan como una ejecución nueva de esta revisión.

## Funciones bloqueadas por contrato

Pregunta secreta: no se encontró un contrato para configurar o verificar ese factor. La variante de tercer factor prevista en los tipos del cliente no constituye una autenticación adicional funcionando. Quedan pendientes el contrato y las pruebas de respuestas erróneas, límites y recuperación.

Listado y cierre de otras sesiones: no existen rutas consultables para presentar sesiones de la cuenta y revocar una seleccionada. La existencia de la tabla interna y del logout actual no completa ese requisito. Quedan pendientes las pruebas de aislamiento entre cuentas y revocación selectiva cuando exista el contrato.

PR #17: falta la operación de activación y suspensión global y la identificación de roles. PR #18: falta la fecha de vigencia futura. Ambos permanecen como borradores, sin inventar endpoints ni cambiar esas funciones del backend.

## Incidencias y criterio de cierre

DEF-W01. Falló el caso de autoasignación de empleados del registro (`registro-proveedor.spec.ts:287`): esperaba el paso de empleados y encontró la introducción. Está presente en `develop`; no se corrigió durante esta revisión documental.

DEF-W02. Falló el caso del enlace desde la bandeja hacia sanciones (`support-inbox.spec.ts:67`): selecciona el primer enlace y recibe el destino al detalle del reporte. Se debe localizar el enlace específico a sanciones y repetir el caso. No se concluye por ese fallo aislado que la navegación de sanciones sea inaccesible.

La salida global fue 1. No hay una ejecución general aprobada al corte. Se adjuntan capturas de los ocho recorridos funcionales principales. Para cerrar la verificación deben quedar resueltos o formalmente tratados los dos fallos, completarse los escenarios de seguridad pendientes, ejecutarse las pruebas integradas y comprobarse la configuración del despliegue. Las dependencias de contrato deben conservar su estado bloqueado hasta que exista una implementación verificable.
