# Manual de usuario: funciones web de Fernanda

Fixora. María Fernanda De la Cruz González. Revisión: 7 de diciembre de 2026.

Esta guía cubre los apartados de registro, seguimiento, personal, categorías, sanciones y estadísticas desarrollados en esta participación. Los pasos de locales y empleados y los demás apartados del portal se consultan en las secciones correspondientes del manual general.

## Registro del encargado y del negocio

Acceso: `/registro-proveedor`. No es necesario iniciar sesión para comenzar.

1. Lee la explicación del registro y selecciona **Seguir**.
2. En **Datos del encargado**, escribe nombre, apellido paterno y correo. Completa los campos opcionales que necesites.
3. Escribe una contraseña de al menos ocho caracteres y repítela en **Confirmar contraseña**. Usa **Mostrar** u **Ocultar** si necesitas revisarla.
4. Selecciona **Continuar**. Si algún dato está incompleto o no tiene el formato correcto, corrígelo en el campo señalado.
5. En **Datos del negocio**, escribe nombre, teléfono de diez dígitos y correo del negocio. Elige **Independiente** o **Con sucursales**, según cómo opere.
6. Selecciona **Continuar** para seguir con los demás pasos del asistente. **Anterior** permite regresar y revisar la información.

El avance se conserva en la sesión del navegador. Las contraseñas no se guardan en el borrador: después de recargar tendrás que escribirlas de nuevo. **Borrar avance** reinicia el registro. Este borrador no equivale a enviar una solicitud.

## Documentos requeridos

Acceso: paso **Documentos requeridos**, después de completar los apartados anteriores del asistente.

1. Revisa la lista de requisitos que corresponde al tipo de negocio elegido. Los nombres y la obligatoriedad los determina el catálogo del sistema.
2. Selecciona la evidencia en el campo de cada requisito. Se aceptan archivos PDF, JPG, PNG o WEBP de hasta 15 MB por archivo.
3. Comprueba el nombre, el estado y la vista previa del archivo y revisa los avisos de vigencia del requisito. La fecha de vencimiento se solicita cuando corresponde en el reenvío de correcciones.
4. Sustituye cualquier archivo que muestre un error. Adjuntar evidencia en este paso no significa que ya haya sido aprobada por administración.

Si la lista no se puede cargar, utiliza **Reintentar**. No continúes suponiendo que no se necesitan documentos. Al recargar la página puede ser necesario volver a seleccionar los archivos; el borrador no guarda su contenido.

## Estado de la solicitud y correcciones

Acceso: `/estado-solicitud`, con la cuenta de proveedor vinculada a la solicitud. Una cuenta que todavía está por aprobar puede consultar este apartado con su acceso limitado.

1. Revisa el estado mostrado: pendiente, aprobada, rechazada o documentación incompleta.
2. Lee el comentario general y los comentarios de los documentos. Usa la opción de actualizar para volver a consultar la revisión.
3. Si aparece **Evidencia por corregir**, selecciona una nueva evidencia para cada documento rechazado o requisito obligatorio faltante.
4. Cuando se solicite, escribe una fecha de vencimiento posterior al día actual.
5. Selecciona **Reenviar documento** y espera la confirmación. La vista vuelve a consultar el estado de la solicitud.

No es necesario reenviar los documentos que ya fueron aceptados. Si el envío falla, lee el mensaje y vuelve a intentarlo; la selección se conserva mientras permanezcas en la pantalla. Una solicitud rechazada no se presenta automáticamente como una solicitud con correcciones habilitadas.

## Alta de administradores y soporte

Acceso: **Administración, Equipo**, en `/administrador/equipo`. La creación de estas cuentas está reservada al administrador principal.

1. Captura nombre, apellido paterno y correo de la nueva cuenta. El apellido materno, teléfono y fecha de nacimiento son opcionales.
2. Selecciona el rol **Administrador** o **Soporte**.
3. Escribe y confirma la contraseña. Debe tener al menos ocho caracteres y no superar 72 bytes; algunos caracteres ocupan más de un byte.
4. Selecciona **Crear cuenta** y espera la confirmación que muestra el correo, el rol y el estado creados.

Si el servidor indica que no tienes permiso, el formulario queda bloqueado para nuevos envíos. Después de una creación confirmada se limpian los campos de contraseña. No compartas capturas que muestren contraseñas o datos personales reales.

## Catálogo de categorías

Acceso: **Administración, Categorías**, en `/administrador/categorias`.

1. En **Nueva categoría**, escribe el nombre. El identificador de texto llamado **Slug** es opcional: si se deja vacío al crear, el sistema lo genera.
2. Si corresponde, escribe la **Clave del ícono** de un recurso disponible en la app. El campo no carga una imagen.
3. Indica un orden entero igual o mayor que cero y marca **Activa** si debe estar disponible.
4. Selecciona **Guardar categoría** y revisa la confirmación.
5. Para cambiar una categoría, búscala en la lista, selecciona **Editar**, modifica sus datos y vuelve a guardar. **Cancelar edición** vuelve al formulario de alta.
6. Para retirarla del catálogo público, selecciona **Desactivar** y después **Confirmar desactivación**. Para habilitarla de nuevo, selecciona **Activar**.

La búsqueda admite nombre o slug. El filtro **Estado** permite ver todas, activas o inactivas. Desactivar no elimina definitivamente el registro.

## Sanciones y marcas de usuarios

Acceso: `/administrador/sanciones` para Administración o `/soporte/sanciones` para Soporte. También se puede abrir desde el enlace de sanciones de un reporte.

1. Escribe el **ID del reporte** y selecciona **Consultar reporte**. Comprueba el folio, la descripción y el usuario señalado.
2. Elige el tipo: restricción temporal, baja de reputación o marca de usuario problemático.
3. Escribe un motivo de entre cinco y mil caracteres. Para una restricción temporal, indica un vencimiento futuro de hasta 365 días. En las marcas, el vencimiento es opcional.
4. Selecciona **Revisar sanción**, comprueba el resumen y confirma si los datos son correctos. Si no lo son, cancela y corrígelos.
5. Consulta la lista y filtra por usuario, tipo o estado. La paginación permite recorrer los resultados.
6. Para retirar una sanción vigente, selecciona su acción de retiro, escribe el motivo, revisa el resumen y confirma. Después consulta el estado **Retirada**.

Un reporte sin usuario señalado no permite preparar una sanción. Si el sistema rechaza la operación por permisos, duplicidad o vencimiento, revisa el mensaje antes de intentar otra vez. Una marca de reputación es un aviso; no suspende globalmente la cuenta. La restricción temporal impide nuevas solicitudes del cliente según las reglas del servidor.

## Estadísticas del panel

Acceso: `/administrador`, con una cuenta de Administración.

1. Revisa el resumen de proveedores, servicios, reportes y comisiones. Los importes se expresan en pesos mexicanos.
2. Si necesitas otro periodo, completa **Desde** y **Hasta** y selecciona **Aplicar periodo**. Las fechas incluyen ambos días y se interpretan en America/Mexico_City.
3. Usa **Últimos 30 días** para restablecer el periodo habitual. Se permiten periodos de hasta 366 días; con una sola fecha se completa un intervalo de 30 días.
4. Usa **Actualizar** para obtener nuevamente las cifras. Si falla la consulta, selecciona **Reintentar**.

Los indicadores marcados como **Ahora** incluyen pendientes actuales de cualquier fecha. Los del **Periodo** se limitan al intervalo elegido. Por eso una comisión pendiente global puede ser mayor que la del periodo. Un cero significa que no hay registros para ese indicador; un mensaje de error significa que la consulta no pudo completarse.
