# Casos de prueba del frontend de Fernanda

Responsable: María Fernanda De la Cruz González. Ejecución: 7 de diciembre de 2026. Versión: `develop`, `0ae063f`.

Se ejecutaron 96 pruebas en 22 archivos: 94 aprobadas y dos fallidas. Además, se recorrieron las funciones en un navegador y se tomaron capturas del frontend real. Las cuentas y los datos son ficticios, y las respuestas se sirven desde fixtures locales; no se conectó una base de datos ni se presenta esa comprobación como integración con una API real. Las capturas se incluyen únicamente en este documento, no en el manual de usuario. El resultado automatizado y el observado en la interfaz se distinguen en cada caso.

## CP-F01. Rutas y sesión

Ticket: base de sesión del PR #5. Precondición: entorno de pruebas con almacenamiento limpio y respuestas HTTP controladas.

Procedimiento: entrar sin sesión a una ruta protegida; repetir con un rol local que no coincide con el devuelto por `/api/me`; provocar dos respuestas 401 simultáneas; repetir con un 403 y con un refresh rechazado.

Resultado esperado: redirección a login o a Sin permiso; prevalece el rol de la API; una sola renovación para las solicitudes simultáneas; no se renueva por un 403; se limpia la sesión si se rechaza la renovación. El Bearer no se envía al login ni a un dominio externo.

Resultado obtenido: las dos pruebas de guards y las cuatro de interceptor aprobaron. No demuestra la autorización del servidor frente a peticiones directas.

Comprobación visual: sin sesión se abrió el login en lugar del panel; con una cuenta ficticia de proveedor se mostró Sin permiso al intentar entrar a Administración. La captura muestra este segundo resultado.

![CP-F01. Acceso denegado a una cuenta de proveedor](../evidencias/fernanda/interfaz/cp-f01-principal.jpg)

## CP-F02. Encargado, negocio y borrador

Ticket: FRONTENDAN-4. Precondición: asistente inicializado sin borrador anterior.

Procedimiento: avanzar con datos incompletos; completar encargado y negocio con datos ficticios; guardar el borrador y revisar las claves persistidas.

Resultado esperado: los errores impiden avanzar; los datos válidos permiten continuar; la contraseña y su confirmación quedan fuera del borrador.

Resultado obtenido: aprobaron las tres pruebas correspondientes. La prueba de avance recorre también pasos posteriores integrados por el equipo; esa cobertura no cambia su autoría. El fallo general del caso de autoasignación de empleados se registra por separado y no invalida el resultado específico del borrador.

Comprobación visual: los campos incompletos mostraron errores; después se capturaron los datos del encargado y del negocio y se avanzó con el tipo Independiente. La captura corresponde al negocio completado. La exclusión de contraseñas del borrador se comprueba en la prueba automatizada, no se deduce de la imagen.

![CP-F02. Datos del negocio completados con información ficticia](../evidencias/fernanda/interfaz/cp-f02-principal.jpg)

## CP-F03. Documentos requeridos y reintento

Ticket: FRONTENDAN-5 y corrección del PR #13. Precondición: catálogo simulado para el tipo de proveedor elegido.

Procedimiento: seleccionar un PDF admitido; intentar seleccionar un TXT; responder al catálogo de forma asíncrona; simular un error y reintentar la consulta.

Resultado esperado: el PDF queda listo; el TXT se rechaza; la lista se actualiza sin quedarse en Cargando; tras el error se ofrece Reintentar y una nueva respuesta permite recuperar el listado.

Resultado obtenido: las cuatro pruebas aprobaron. En el navegador se rechazó un TXT y se seleccionó un PDF de prueba, que quedó como Listo con nombre y enlace de vista previa. Sigue pendiente comprobar el límite de 15 MB, abrir las distintas vistas previas y completar la carga contra el servidor real. El filtro de MIME del cliente no prueba la inspección del archivo en el servidor. Listo describe la selección local; no confirma un archivo guardado en el backend.

![CP-F03. Documento PDF seleccionado y requisitos visibles](../evidencias/fernanda/interfaz/cp-f03-principal.jpg)

## CP-F04. Estado y corrección de solicitud

Ticket: FRONTENDAN-9. Precondición: solicitud propia con un documento rechazado, uno aceptado y un requisito obligatorio faltante.

Procedimiento: cargar el estado; revisar las correcciones ofrecidas; intentar reenviar sin la vigencia requerida; enviar con los datos válidos; simular un rechazo de la API.

Resultado esperado: solo se ofrecen el rechazado y el faltante; se exige vigencia cuando corresponde; se envía multipart y se vuelve a consultar el estado; un fallo conserva el archivo seleccionado.

Resultado obtenido: aprobaron las tres pruebas del componente y la prueba de contrato multipart. Pendiente validar el aislamiento entre dos cuentas de proveedor con una API real.

Comprobación visual: se mostraron las observaciones y únicamente las evidencias por corregir. Se reenviaron el documento rechazado y el faltante; este último con una fecha futura. Tras las respuestas simuladas, el estado pasó a En revisión. La captura muestra el estado posterior al reenvío.

![CP-F04. Solicitud en revisión después de reenviar las evidencias](../evidencias/fernanda/interfaz/cp-f04-principal.jpg)

## CP-F05. Alta de personal administrativo

Ticket: FRONTENDAN-11. Precondición: formulario de alta y servidor simulado.

Procedimiento: enviar datos válidos con opcionales vacíos; probar una contraseña que supera 72 bytes; simular una respuesta 403.

Resultado esperado: se normalizan los datos, se omiten los opcionales vacíos y se limpia la contraseña al confirmar el alta; se rechaza el exceso de bytes; el 403 bloquea nuevos envíos.

Resultado obtenido: las tres pruebas aprobaron. Pendiente comprobar con cuentas reales la distinción entre administrador principal y administrador ordinario. No se creó personal en una base real durante esta ejecución.

Comprobación visual: se creó una cuenta ficticia de Soporte y apareció la confirmación. Los campos de contraseña quedaron vacíos después del resultado. La respuesta de creación fue simulada y no creó una cuenta en la base de datos del proyecto.

![CP-F05. Confirmación del alta y campos de contraseña limpios](../evidencias/fernanda/interfaz/cp-f05-principal.jpg)

## CP-F06. Catálogo de categorías

Ticket: FRONTENDAN-12. Precondición: controlador HTTP de pruebas.

Procedimiento: consultar categorías activas e inactivas, crear y editar una categoría y alternar su estado a través del cliente de API.

Resultado esperado: se utilizan la consulta administrativa, POST para alta, PATCH para cambios y DELETE para desactivación; los identificadores se conservan en las rutas correctas.

Resultado obtenido: las tres pruebas del contrato aprobaron. En la interfaz se creó Jardinería de prueba con orden 4, se localizó mediante la búsqueda y se desactivó después de confirmar. La captura muestra el registro Inactivo y la opción de Activar. La edición y la persistencia con la API real siguen pendientes; esos alcances no se atribuyen a los tres tests HTTP.

![CP-F06. Categoría de prueba localizada y desactivada](../evidencias/fernanda/interfaz/cp-f06-principal.jpg)

## CP-F07. Aplicar y retirar sanciones

Ticket: FRONTENDAN-19. Precondición: reporte simulado con usuario señalado y listado de sanciones de prueba.

Procedimiento: consultar el reporte; cambiarlo después de la consulta; intentar preparar una restricción sin vencimiento; confirmar una marca válida; responder con un conflicto; preparar el retiro con motivo y confirmación.

Resultado esperado: reporte y usuario permanecen vinculados; no se acepta un reporte cambiado; se valida el vencimiento; no se envían cambios antes de confirmar; se muestra el conflicto y se conservan los datos; solo se retiran sanciones vigentes.

Resultado obtenido: aprobaron cinco pruebas del componente y tres del contrato HTTP. Falló el caso adicional del enlace desde la bandeja: toma el primer enlace, que ahora abre el detalle del reporte. Queda pendiente corregir el selector y repetirlo; no se declara aprobado el recorrido completo desde la bandeja.

Comprobación visual: se consultó el reporte ficticio 41, se aplicó una marca vinculada al usuario 8 después de confirmar y se retiró con un motivo. Al filtrar Retirada se mostró la marca y su motivo de retiro. El acceso directo a Sanciones sí se recorrió; el caso automatizado del enlace desde la bandeja conserva su fallo pendiente.

![CP-F07. Marca retirada con usuario, reporte y motivo registrados](../evidencias/fernanda/interfaz/cp-f07-principal.jpg)

## CP-F08. Estadísticas administrativas

Ticket: FRONTENDAN-20. Precondición: resumen simulado con cifras conocidas y respuestas asíncronas.

Procedimiento: consultar el resumen; aplicar y restablecer un periodo; mostrar un conjunto sin servicios; responder con un error después de una consulta correcta; recuperar la consulta.

Resultado esperado: se muestran los valores recibidos; se distinguen pendientes globales y datos del periodo; los ceros no producen barras inválidas; las cifras anteriores se ocultan al fallar una actualización; se permite reintentar.

Resultado obtenido: aprobaron ocho pruebas del componente y dos del contrato HTTP. Pendiente contrastar las cifras y los límites del periodo con la API y la base de datos reales.

Comprobación visual: aparecieron las cifras conocidas del fixture: tres proveedores pendientes, cinco servicios, cuatro reportes abiertos y cien pesos de comisiones generadas. Un periodo con fecha inicial posterior a la final mostró una validación; se restablecieron los últimos treinta días. La captura muestra los indicadores consultados.

![CP-F08. Indicadores del tablero con datos de prueba conocidos](../evidencias/fernanda/interfaz/cp-f08-principal.jpg)

## Casos bloqueados y evidencia por completar

FRONTENDAN-13 y FRONTENDAN-16 no se incluyen como recorridos aprobados de `develop`: los PR #17 y #18 permanecen en borrador. Sus dependencias se detallan en el README de esta carpeta.

Las ocho capturas principales tienen correspondencia con su ID de caso, fecha y versión en el reporte. Son imágenes del navegador, sin modificar el contenido de la interfaz y sin datos personales reales. Los JPEG originales y el registro de su procedencia acompañan la entrega. Quedan pendientes los escenarios negativos adicionales y las comprobaciones integradas que se indican en cada caso.

Los fallos de autoasignación del registro y del selector del enlace de soporte están presentes en el código recién actualizado y se conservan en el JUnit. La ejecución completa terminó con salida 1. No se modificaron esos módulos para convertir el reporte documental en una ejecución aprobada.
