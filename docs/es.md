# Skolengo (ENT)

Horario y deberes de los ENT Skolengo/Kosmos (complementa PRONOTE y EcoleDirecte). Servicio en la nube, solo Francia.

## Instalación

1. En Gladys, abre **Integraciones** y luego la tienda de integraciones externas.
2. Busca **Skolengo (ENT)** y haz clic en **Instalar**.
3. Espera a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Inicia sesión una vez, fuera de Gladys, en el ENT Skolengo de tu centro para obtener un token de actualización OpenID Connect (el mismo inicio de sesión de la aplicación móvil de Skolengo). Abre la pestaña **Configuración** y rellena: la URL de descubrimiento (`.well-known/openid-configuration`) de tu ENT, el ID de cliente (y el secreto si hace falta), el token de actualización y el ID del alumno. La zona horaria, los días por delante (14 por defecto) y el intervalo de actualización (15 minutos por defecto, mínimo 5) son opcionales. Pulsa **Probar la conexión**: la integración lee tus datos y muestra su estado. Si Skolengo rechaza el token, pega uno nuevo. El servicio renueva el token y la integración guarda el nuevo por sí misma.

## Uso

Una vez configurada, añade el dispositivo **Skolengo** desde la pantalla de descubrimiento. Tiene cinco sensores de solo lectura: deberes pendientes, clases de hoy, clases canceladas hoy (contadores), próxima clase y próximo deber (textos). Se actualizan en el intervalo elegido y sirven en paneles y escenas. Los puntos de acceso del horario y los deberes son los de la aplicación móvil de Skolengo; no es una API pública oficial y puede cambiar.

## Escenas y paneles

**Disparadores**: _Nuevo deber_ (filtro por asignatura; variables: asignatura, título, fecha de entrega) y _Clase cancelada_ (variables: asignatura, título, inicio, aula). Se activan una vez por elemento nuevo, nunca en la primera lectura tras un arranque. **Acción**: _Actualizar Skolengo_ lee los datos al instante y devuelve los deberes pendientes, las clases de hoy y las canceladas de hoy. **Widget**: _Resumen escolar_ muestra los contadores, la próxima clase y deber, la lista de deberes pendientes y un botón de actualizar.

## Límites

Solo los 10 primeros elementos nuevos de una lectura activan un evento. La lista de deberes ya vistos se guarda en memoria: tras un reinicio, la primera lectura vuelve a ser silenciosa.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-skolengo-ent/issues).
