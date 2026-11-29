# Manual de exposición de Dixema

## Idea central para presentar

Dixema es una tienda B2B: conecta compradores que buscan abastecer sus negocios
con proveedores que publican y administran productos. El comprador puede
explorar el catálogo, guardar productos, armar un carrito y generar un pedido.
El proveedor puede administrar su catálogo y avanzar la atención de los
pedidos. Parte del flujo ya trabaja con datos persistentes; el pago se presenta
en modo demostración y el chat es una simulación local.

El proyecto está construido con Next.js 16 y TypeScript. Según la hoja del
equipo, usa Neon para PostgreSQL y está publicado en Vercel; también cuenta con
una configuración Docker. El repositorio confirma la estructura de Next.js,
Prisma, las migraciones, Docker y las integraciones de código, pero no permite
comprobar por sí solo el estado actual de esos servicios externos.

El equipo indica que parte del diseño visual se tomó de una aplicación móvil
Flutter para compradores. Esa aplicación no está en este repositorio, así que
no se puede comparar aquí pantalla por pantalla.

## Guion breve de apertura

> “Dixema busca simplificar las compras al mayoreo. Separa la experiencia del
> comprador y del proveedor: el comprador descubre productos y crea pedidos; el
> proveedor publica productos y da seguimiento a la preparación y el envío.
> Los datos principales se guardan en una base PostgreSQL. Para la exposición,
> el pago se simula: la integración con Mercado Pago está implementada, pero no
> se realiza un cobro real en la demostración.”

## Módulos

En cada módulo, “por qué se eligió” describe la necesidad que atiende. Cuando
el código y el historial no documentan la razón de una decisión técnica, se
señala expresamente para que el equipo la confirme.

### 1. Registro de compradores

1. **Qué problema resuelve:** Permite que un comprador tenga una cuenta propia
   para guardar sus datos de compra.
2. **Cómo funciona para el usuario:** En `/registro_usuario` llena el
   formulario y, si el registro se completa, entra al inicio del comprador.
3. **Cómo se implementó a nivel general:** La acción `registerBuyer` revisa
   que el correo no exista, guarda la contraseña como hash y crea un usuario
   con rol `BUYER`. El código está en
   [registro_usuario/page.tsx](../src/app/registro_usuario/page.tsx) y
   [auth.ts](../src/actions/auth.ts).
4. **Tecnologías:** Next.js y TypeScript presentan el formulario; Prisma lo
   guarda en PostgreSQL; `bcryptjs` protege la contraseña almacenada.
5. **Por qué se eligió:** Resuelve el acceso personalizado del comprador. La
   razón de elegir esta combinación técnica: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El formulario recoge región, país y
   dirección, pero la acción actual solo guarda nombre, correo, contraseña y
   teléfono. El botón de Google está en la pantalla, pero no inicia un registro
   con Google.
7. **Qué es simulación o demo:** No es una simulación: la cuenta se guarda en la
   base de datos. El acceso con Google sí es solo un botón visual.

### 2. Registro de proveedores

1. **Qué problema resuelve:** Permite que un proveedor abra una cuenta y
   comience a publicar productos para compradores.
2. **Cómo funciona para el usuario:** En `/registro_proveedor` captura sus
   datos, el nombre de la empresa y el RFC; al terminar pasa a la gestión de
   productos.
3. **Cómo se implementó a nivel general:** `registerSeller` crea una empresa
   (`Company`) y un usuario con rol `SELLER` vinculado a ella, y crea una
   sesión. Referencias: [registro_proveedor/page.tsx](../src/app/registro_proveedor/page.tsx)
   y [auth.ts](../src/actions/auth.ts).
4. **Tecnologías:** Next.js, TypeScript, Prisma, PostgreSQL, `bcryptjs` y la
   sesión firmada de la aplicación.
5. **Por qué se eligió:** El proveedor necesita una cuenta asociada a una
   empresa para administrar su catálogo. El motivo de no incluir un proceso de
   aprobación inicial: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El código no implementa aprobación
   administrativa de empresas. El RFC se guarda en el registro de empresa.
7. **Qué es simulación o demo:** La creación de cuenta y empresa persiste en la
   base de datos; no es una cuenta de muestra.

### 3. Inicio de sesión

1. **Qué problema resuelve:** Permite que compradores y proveedores regresen a
   su espacio privado.
2. **Cómo funciona para el usuario:** Usa `/login_usuario` o
   `/login_proveedor`, introduce correo y contraseña y llega a la sección de su
   rol.
3. **Cómo se implementó a nivel general:** Ambas pantallas llaman a
   `loginUser`, que compara la contraseña con el hash guardado y crea la
   sesión. El proxy restringe después las rutas según el rol. Referencias:
   [login_usuario/page.tsx](../src/app/login_usuario/page.tsx),
   [login_proveedor/page.tsx](../src/app/login_proveedor/page.tsx),
   [auth.ts](../src/actions/auth.ts) y [proxy.ts](../src/proxy.ts).
4. **Tecnologías:** Next.js, TypeScript, Prisma, PostgreSQL, `bcryptjs` y una
   cookie de sesión firmada.
5. **Por qué se eligió:** Los dos roles necesitan un acceso separado a sus
   herramientas. La razón de diseño para compartir una acción de login:
   [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El botón de Google del login del comprador
   no tiene una integración OAuth conectada. La acción común no recibe un rol
   esperado; el control de acceso se aplica en las rutas protegidas.
7. **Qué es simulación o demo:** El inicio con correo y contraseña usa
   usuarios reales de la base; el botón de Google no autentica.

### 4. Recuperación de contraseña con Resend

1. **Qué problema resuelve:** Ayuda a recuperar el acceso cuando el usuario
   olvidó su contraseña.
2. **Cómo funciona para el usuario:** Solicita un código, lo introduce y
   establece una contraseña nueva. El flujo conserva si debe regresar al login
   de comprador o al de proveedor.
3. **Cómo se implementó a nivel general:** `requestPasswordReset` guarda un
   código de seis dígitos con vigencia de 15 minutos y lo envía con Resend.
   `verifyPasswordResetCode` y `updatePassword` validan el código en servidor.
   Referencias: [olvide_contrasena/page.tsx](../src/app/olvide_contrasena/page.tsx),
   [codigo_verificacion/page.tsx](../src/app/codigo_verificacion/page.tsx),
   [cambiar_contrasena/page.tsx](../src/app/cambiar_contrasena/page.tsx) y
   [auth.ts](../src/actions/auth.ts).
4. **Tecnologías:** Prisma guarda el token temporal; Resend envía correo; la
   validación final ocurre en el servidor.
5. **Por qué se eligió:** El código enviado al correo comprueba que quien
   solicita el cambio tiene acceso a esa cuenta. El motivo de elegir Resend:
   [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** Según el equipo, sin dominio verificado en
   Resend el correo solo puede llegar a la cuenta autorizada de Resend. El
   registro normal no envía correos. La disponibilidad de Resend y del dominio
   no fue comprobada durante esta revisión.
7. **Qué es simulación o demo:** El flujo de código y actualización está
   implementado; la entrega efectiva del correo depende de Resend y de su
   configuración. No se debe prometer que llega a cualquier destinatario sin
   validar el dominio.

### 5. Catálogo

1. **Qué problema resuelve:** Permite que el comprador descubra artículos
   disponibles para compra al mayoreo.
2. **Cómo funciona para el usuario:** `/iniciousuarios` muestra productos
   recientes y ofrece una vista de detalles del producto.
3. **Cómo se implementó a nivel general:** La página consulta productos
   activos con stock positivo, los ordena por fecha y muestra hasta 12. Sus
   datos vienen de Prisma y no del archivo de productos de muestra.
   Referencias: [iniciousuarios/page.tsx](../src/app/iniciousuarios/page.tsx) y
   [iniciousuarios-client.tsx](../src/app/iniciousuarios/iniciousuarios-client.tsx).
4. **Tecnologías:** Next.js separa la consulta en servidor de la interacción
   en navegador; TypeScript y Prisma estructuran los datos. Las imágenes de
   productos se alojan en Cloudinary y la base guarda sus URL; las imágenes de
   categoría se asignan con nombres/slugs y archivos estáticos.
5. **Por qué se eligió:** Una vista de productos permite que el comprador
   explore la oferta antes de iniciar el checkout. La razón del límite de 12
   productos: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** Cada producto admite un precio de mayoreo
   y una cantidad mínima (un nivel). Las imágenes de categorías no se
   administran desde una pantalla; se relacionan con un mapa estático. No se
   encontró una ruta exclusiva de detalle: el detalle aparece dentro del
   catálogo.
7. **Qué es simulación o demo:** Los productos mostrados en el catálogo salen
   de la base de datos. Los productos de `src/datac` se usan en el chat local,
   no como fuente del catálogo actual.

### 6. Categorías

1. **Qué problema resuelve:** Organiza el catálogo para que el comprador pueda
   encontrar productos por tipo.
2. **Cómo funciona para el usuario:** `/categorias` muestra categorías,
   cantidades y productos filtrables.
3. **Cómo se implementó a nivel general:** La pantalla consulta `Category` y
   `Product` con Prisma; el seed carga 15 categorías. Referencias:
   [categorias/page.tsx](../src/app/categorias/page.tsx),
   [categorias-client.tsx](../src/app/categorias/categorias-client.tsx) y
   [seed.ts](../prisma/seed.ts).
4. **Tecnologías:** Prisma y PostgreSQL guardan categorías y productos; Next.js
   sirve la consulta y el filtrado visual.
5. **Por qué se eligió:** Las categorías reducen la dificultad de navegar un
   catálogo mayorista. El motivo de mantener 15 categorías fijas:
   [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** No hay pantalla para crear, editar o
   eliminar categorías. Las imágenes se asignan por un mapa estático. El conteo
   considera productos activos, aunque tengan stock cero.
7. **Qué es simulación o demo:** Los productos y conteos se consultan de la
   base; la lista inicial de 15 categorías proviene de un seed, no de una
   administración en la interfaz.

### 7. Carrito

1. **Qué problema resuelve:** Reúne los productos que un comprador quiere
   adquirir antes de crear un pedido.
2. **Cómo funciona para el usuario:** En `/carrito` puede revisar artículos,
   cambiar cantidades o quitarlos y continuar al pago.
3. **Cómo se implementó a nivel general:** `agregarAlCarrito`,
   `cambiarCantidad`, `quitarDelCarrito` y `obtenerCarrito` operan sobre
   `Cart`/`CartItem`, asociados al comprador autenticado. También revisan
   producto activo, stock y mínimo de compra. Referencias:
   [carrito-client.tsx](../src/app/carrito/carrito-client.tsx),
   [cart.ts](../src/actions/cart.ts) y
   [ShopContext.tsx](../src/context/ShopContext.tsx).
4. **Tecnologías:** Server Actions de Next.js llaman a Prisma; PostgreSQL
   conserva el carrito por usuario.
5. **Por qué se eligió:** Un carrito compartido entre visitas evita depender
   solo del estado temporal de una pantalla. La razón y fecha exactas del
   cambio desde el almacenamiento local: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** Los precios mayoristas se recalculan con
   los niveles guardados en la base. El equipo indica que el prototipo guardaba
   carrito en `localStorage`, pero los snapshots históricos consultados no
   confirman claramente esa persistencia específica; véase la historia.
7. **Qué es simulación o demo:** El carrito actual se guarda en la base de
   datos, no en `localStorage`. La afirmación sobre el carrito del prototipo
   queda pendiente de confirmación.

### 8. Cotizaciones

1. **Qué problema resuelve:** Una cotización permitiría que el comprador
   solicite o negocie una oferta antes de confirmar una compra mayorista.
2. **Cómo funciona para el usuario:** No hay pantalla ni flujo de cotización
   disponible para usar.
3. **Cómo se implementó a nivel general:** El esquema contiene
   `QuoteRequest`, `QuoteItem` y estados de cotización, pero no se encontraron
   acciones para crear, responder, aceptar o rechazar cotizaciones.
   Referencias: [schema.prisma](../prisma/schema.prisma) y
   [productos.ts](../src/actions/productos.ts), donde solo aparece limpieza de
   artículos de cotización al eliminar un producto.
4. **Tecnologías:** Solo existe la estructura de datos en Prisma/PostgreSQL.
5. **Por qué se eligió:** El esquema sugiere que se contempló ese flujo; su
   alcance y motivo de no haberlo terminado: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** No se debe presentar como una función
   disponible. El nivel mayorista implementado es un precio con cantidad mínima
   por producto; no sustituye un proceso de cotización.
7. **Qué es simulación o demo:** No es una demo navegable: la funcionalidad no
   existe en la interfaz ni en acciones. Solo están los modelos de datos.

### 9. Pedidos

1. **Qué problema resuelve:** Registra la compra y permite que comprador y
   proveedores sigan su estado.
2. **Cómo funciona para el usuario:** El comprador crea un pedido desde
   checkout y luego consulta `/mis_pedidos` o el detalle `/pedido/[id]`.
3. **Cómo se implementó a nivel general:** `crearPedido` guarda pedido,
   artículos, dirección e importes en la base. `confirmarPedido` cambia el
   pedido pendiente, descuenta stock en una transacción, vacía el carrito y
   notifica a los proveedores. Referencias: [checkout.ts](../src/actions/checkout.ts),
   [orders.ts](../src/lib/orders.ts) y
   [mis_pedidos/page.tsx](../src/app/mis_pedidos/page.tsx).
4. **Tecnologías:** Prisma/PostgreSQL, transacciones y Server Actions.
   Una transacción agrupa operaciones para que se confirmen juntas o se
   reviertan ante un error.
5. **Por qué se eligió:** El pedido conserva una referencia común para pago,
   preparación y seguimiento. El motivo de usar un único estado para pedidos
   con varios proveedores: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El estado pertenece al pedido completo.
   Si hay varios proveedores, cuando uno avanza el pedido el estado cambia
   para todo el pedido; es una limitación conocida. El RFC se puede guardar,
   pero no se genera una factura CFDI.
7. **Qué es simulación o demo:** El registro del pedido y sus artículos es
   real en la base de datos. En modo demo, lo simulado es la decisión del
   resultado de pago.

### 10. Pago

1. **Qué problema resuelve:** Permite marcar el pedido como pagado y comenzar
   su preparación.
2. **Cómo funciona para el usuario:** En la exposición se usan controles para
   simular pago aprobado o rechazado, sin realizar un cobro real.
3. **Cómo se implementó a nivel general:** El código puede crear una orden de
   Mercado Pago con su SDK oficial y recibir confirmaciones por webhook. El
   webhook valida la firma y la confirmación del pedido evita aplicar dos
   veces el descuento de stock. En modo demo, `simularPago` produce el
   resultado de demostración.
   Referencias: [checkout.ts](../src/actions/checkout.ts),
   [mercadopago.ts](../src/lib/mercadopago.ts),
   [payment-mode.ts](../src/lib/payment-mode.ts),
   [route.ts](../src/app/api/webhooks/mercadopago/route.ts) y
   [orders.ts](../src/lib/orders.ts).
4. **Tecnologías:** SDK oficial de Mercado Pago; webhook, que es una llamada
   del proveedor de pagos al servidor para notificar un cambio; y PostgreSQL
   para guardar el resultado.
5. **Por qué se eligió:** El modo demo permite mostrar el ciclo de pago sin
   cobrar. Según el equipo, el modo de exposición responde al contexto
   académico; la razón para elegir Mercado Pago: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** La integración real requiere credenciales
   de producción, dominio público y webhook configurado. Según el equipo, la
   entrega se opera en `demo`. El código usa Mercado Pago si el modo no es
   `demo`; por eso debe confirmarse la configuración antes de exponer.
7. **Qué es simulación o demo:** Los botones de aprobado/rechazado son
   simulados y no generan cargos. La integración con Mercado Pago está en el
   código, pero no se debe afirmar que la demostración realiza cobros reales.

### 11. Rastreo

1. **Qué problema resuelve:** Informa al comprador si el pedido está en
   preparación, enviado o entregado.
2. **Cómo funciona para el usuario:** En `/pedido/[id]/rastreo` consulta el
   estado y, si se registró el envío, la paquetería y el número de guía.
3. **Cómo se implementó a nivel general:** El proveedor avanza el pedido desde
   el dashboard. Al marcarlo como enviado, captura paquetería y guía; el
   comprador ve esos datos. Referencias: [ventas-mayoreo.ts](../src/actions/ventas-mayoreo.ts),
   [rastreo/page.tsx](../src/app/pedido/[id]/rastreo/page.tsx) y
   [rastreo-client.tsx](../src/app/pedido/[id]/rastreo/rastreo-client.tsx).
4. **Tecnologías:** Server Action y base de datos guardan el progreso; Next.js
   presenta la línea de tiempo.
5. **Por qué se eligió:** El proveedor puede documentar manualmente el envío
   sin depender de una consulta automática. El equipo atribuye esta decisión a
   la disponibilidad limitada de APIs gratuitas de rastreo.
6. **Limitaciones y adaptaciones:** Es manual: no consulta eventos de
   paqueterías. En pedidos con varios proveedores, el estado compartido avanza
   para todo el pedido.
7. **Qué es simulación o demo:** Los estados y datos ingresados se guardan en
   la base; no hay una simulación de ubicación en vivo ni conexión automática
   con transportistas.

### 12. Comprobante

1. **Qué problema resuelve:** Da al comprador un resumen de lo que pidió y de
   sus importes.
2. **Cómo funciona para el usuario:** En `/pedido/[id]` revisa artículos,
   dirección, importes, estado y método de pago.
3. **Cómo se implementó a nivel general:** La página busca el pedido por su
   ID y por el comprador de la sesión; el cliente muestra el comprobante.
   Referencias: [página del comprobante](../src/app/pedido/[id]/page.tsx) y
   [comprobante-client.tsx](../src/app/pedido/[id]/comprobante-client.tsx).
4. **Tecnologías:** Server Component de Next.js consulta Prisma; el componente
   cliente permite copiar el resumen.
5. **Por qué se eligió:** Proporciona una referencia posterior a la compra. El
   motivo de no generar un documento fiscal dentro de la aplicación:
   [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El sistema solo captura el RFC cuando se
   solicita factura; no emite CFDI. Según el equipo, emitirlo requiere un
   proveedor autorizado de certificación y tiene costo.
7. **Qué es simulación o demo:** El comprobante se basa en el pedido guardado.
   No equivale a una factura fiscal ni a un CFDI.

### 13. Notificaciones

1. **Qué problema resuelve:** Comunica cambios relevantes de pedidos a
   compradores y proveedores.
2. **Cómo funciona para el usuario:** `/notificaciones` y
   `/notificacionesprovedor` muestran avisos; el usuario puede marcar uno o
   todos como leídos y eliminar avisos.
3. **Cómo se implementó a nivel general:** Las acciones comprueban rol y
   propiedad antes de modificar registros. La confirmación de pago notifica a
   proveedores; el avance del proveedor notifica al comprador.
   Referencias: [notificaciones.ts](../src/actions/notificaciones.ts),
   [notificaciones-list.tsx](../src/componentes/notificaciones/notificaciones-list.tsx),
   [orders.ts](../src/lib/orders.ts) y
   [ventas-mayoreo.ts](../src/actions/ventas-mayoreo.ts).
4. **Tecnologías:** PostgreSQL guarda los avisos; componentes compartidos de
   Next.js los presentan en las dos pantallas.
5. **Por qué se eligió:** Los avisos ayudan a que ambas partes conozcan cambios
   del pedido. La razón de no mostrar todavía un conteo dinámico en el
   distintivo del Navbar: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El distintivo de notificaciones del Navbar
   muestra `0` fijo; las pantallas de notificaciones sí consultan datos reales.
7. **Qué es simulación o demo:** Las notificaciones guardadas y sus acciones
   son reales; el número del distintivo del Navbar no lo es.

### 14. Perfil de usuario comprador

1. **Qué problema resuelve:** Da al comprador un lugar para revisar y mantener
   sus datos y direcciones.
2. **Cómo funciona para el usuario:** En `/perfilusuario` ve datos personales,
   direcciones, pedidos recientes y productos recomendados; puede editar datos
   y administrar direcciones.
3. **Cómo se implementó a nivel general:** La página consulta Prisma y las
   acciones `actualizarPerfil`, `crearDireccion`, `reemplazarDireccion` y
   `eliminarDireccion` validan al comprador propietario.
   Referencias: [perfilusuario/page.tsx](../src/app/perfilusuario/page.tsx),
   [perfilusuario-client.tsx](../src/app/perfilusuario/perfilusuario-client.tsx)
   y [perfilusuario.ts](../src/actions/perfilusuario.ts).
4. **Tecnologías:** Next.js, TypeScript, Prisma y PostgreSQL.
5. **Por qué se eligió:** Centraliza información que el comprador necesita
   reutilizar al pagar. La razón de las reglas específicas para reemplazar o
   desactivar direcciones: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** La edición crea una dirección nueva y
   desactiva la anterior. Si la dirección está ligada a pedidos, se conserva
   inactiva para no romper esa referencia.
7. **Qué es simulación o demo:** Los datos del perfil y las direcciones vienen
   de la base de datos.

### 15. Administración de empresas proveedoras

1. **Qué problema resuelve:** Permite que un proveedor mantenga los datos
   públicos de la empresa que ofrece sus productos.
2. **Cómo funciona para el usuario:** En `/profile_proveedor` consulta pedidos
   y productos recientes y puede editar razón social, RFC, descripción, web,
   teléfono y logo.
3. **Cómo se implementó a nivel general:** El registro de proveedor crea y
   vincula `Company`; `actualizarEmpresa` crea o actualiza esa empresa y guarda
   el teléfono en el usuario. Referencias:
   [auth.ts](../src/actions/auth.ts),
   [profile_proveedor/page.tsx](../src/app/profile_proveedor/page.tsx),
   [profile_proveedor-client.tsx](../src/app/profile_proveedor/profile_proveedor-client.tsx)
   y [profile-proveedor.ts](../src/actions/profile-proveedor.ts).
4. **Tecnologías:** Prisma/PostgreSQL para empresas y usuarios; Cloudinary para
   alojar logos y fotos.
5. **Por qué se eligió:** La empresa vincula a los productos con un proveedor
   comercial. El motivo de no crear un panel de verificación:
   [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** No existe panel ADMIN para aprobar
   empresas. El indicador `isVerified` se consulta, pero no se encontró una
   acción que lo cambie. La URL del logo se guarda en la base; el archivo se
   guarda en Cloudinary.
7. **Qué es simulación o demo:** Los datos editables se guardan en la base y
   las imágenes se suben al servicio; no se simula una verificación
   administrativa.

### 16. Chat

1. **Qué problema resuelve:** Ofrece una ayuda rápida dentro del sitio.
2. **Cómo funciona para el usuario:** Abre el widget flotante, permite escribir
   una pregunta y presenta una respuesta o sugerencias rápidas.
3. **Cómo se implementó a nivel general:** `useChat` mantiene mensajes en
   estado del navegador y `getResponse` busca palabras clave y productos de
   ejemplo en `src/datac/products.js`. Referencias:
   [ChatWidget.tsx](../src/app/chat/components/ChatWidget.tsx),
   [usechat.ts](../src/app/chat/hooks/usechat.ts),
   [chatdata.ts](../src/app/chat/utils/chatdata.ts) y
   [products.js](../src/datac/products.js).
4. **Tecnologías:** React y TypeScript en el navegador; respuestas basadas en
   datos locales de JavaScript.
5. **Por qué se eligió:** Una ayuda visible puede orientar al usuario. El
   motivo de no conectarla a un servicio conversacional o a mensajes
   persistentes: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** No habla con un operador ni consulta el
   catálogo real. Los modelos `Conversation` y `Message` están en el esquema,
   pero el widget no los usa. Tampoco existe una página completa `/chat`.
7. **Qué es simulación o demo:** Es una demo local: respuestas predefinidas,
   productos de muestra y mensajes que se pierden al salir o recargar.

### 17. Base de datos

1. **Qué problema resuelve:** Conserva de forma compartida cuentas, catálogo,
   direcciones, carritos, pedidos y notificaciones.
2. **Cómo funciona para el usuario:** El usuario trabaja con sus datos; el
   servidor lee o guarda esos cambios en la base.
3. **Cómo se implementó a nivel general:** Prisma define modelos PostgreSQL y
   las páginas/acciones consultan esos modelos. Hay migraciones versionadas y
   un seed que crea 15 categorías. Referencias:
   [schema.prisma](../prisma/schema.prisma),
   [prisma.ts](../src/lib/prisma.ts),
   [migrations](../prisma/migrations/) y
   [seed.ts](../prisma/seed.ts).
4. **Tecnologías:** PostgreSQL es una base relacional; Prisma conecta el
   código con sus tablas; Neon es el servicio administrado de PostgreSQL que,
   según el equipo, aloja las ramas de desarrollo y publicación.
5. **Por qué se eligió:** La persistencia permite que los datos no dependan del
   navegador de una sola persona. La razón concreta de elegir Neon/Prisma
   frente a alternativas: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** El código no confirma qué migraciones están
   aplicadas en cada base. Según el equipo, la rama de publicación de Neon se
   llama `entrega`, es distinta de desarrollo y las migraciones se aplican
   manualmente.
7. **Qué es simulación o demo:** El código actual usa Prisma para datos de
   negocio. La conexión efectiva a Neon y el estado de la rama se toman de la
   información del equipo; no se comprobaron en esta revisión.

### 18. Seguridad

1. **Qué problema resuelve:** Evita que una persona use pantallas o datos
   privados de otro rol o usuario.
2. **Cómo funciona para el usuario:** Comprador y proveedor inician sesión; el
   sistema permite o bloquea rutas según su rol.
3. **Cómo se implementó a nivel general:** La sesión usa una cookie firmada
   con JWT. El proxy protege rutas; las acciones sensibles vuelven a revisar
   rol y propiedad. El servidor recalcula precios e importes desde la base.
   Referencias: [session.ts](../src/lib/session.ts),
   [proxy.ts](../src/proxy.ts),
   [checkout.ts](../src/actions/checkout.ts) y
   [ventas-mayoreo.ts](../src/actions/ventas-mayoreo.ts).
4. **Tecnologías:** JWT es un token firmado para comprobar la sesión; cookies
   `HttpOnly` limitan el acceso desde scripts del navegador; Prisma ejecuta
   operaciones con filtros de propietario.
5. **Por qué se eligió:** Comprobar la identidad, el rol y la propiedad protege
   cuentas y operaciones. La decisión de arquitectura de seguridad más allá de
   lo documentado: [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** `ADMIN` aparece como rol y puede subir
   imágenes, pero no tiene panel de administración. La revisión describe el
   código encontrado; no es una auditoría de seguridad ni certifica que la
   configuración de producción sea correcta.
7. **Qué es simulación o demo:** Las comprobaciones están en el código. No se
   hizo una prueba de penetración ni se verificó la configuración real del
   entorno.

### 19. Despliegue

1. **Qué problema resuelve:** Hace que la aplicación pueda usarse fuera del
   equipo local de desarrollo.
2. **Cómo funciona para el usuario:** Según el equipo, el sitio publicado está
   en Vercel, conectado a GitHub y usa variables configuradas en el panel.
   Docker se usa para el entorno local.
3. **Cómo se implementó a nivel general:** El repositorio incluye un
   `Dockerfile` por etapas y `docker-compose.yml`; el historial registra
   preparación de Prisma para Vercel. Referencias:
   [Dockerfile](../Dockerfile), [docker-compose.yml](../docker-compose.yml),
   [package.json](../package.json) y
   [README.md](../README.md).
4. **Tecnologías:** Vercel aloja la aplicación según el equipo; Docker empaqueta
   la aplicación y sus dependencias en un contenedor. GitHub conserva el
   repositorio.
5. **Por qué se eligió:** El equipo reporta Vercel para publicar y Docker para
   desarrollo local. La razón comparativa para elegir esos servicios:
   [POR CONFIRMAR POR EL EQUIPO].
6. **Limitaciones y adaptaciones:** La configuración real de Vercel no está
   representada por un archivo de despliegue en el repositorio. Según el
   equipo, las migraciones se ejecutan manualmente y no durante el despliegue.
   La fecha del primer despliegue y su disponibilidad actual:
   [POR CONFIRMAR POR EL EQUIPO].
7. **Qué es simulación o demo:** Docker y los scripts de ejecución están en el
   repositorio. El despliegue en Vercel se reporta como existente por el
   equipo, pero no se verificó en la plataforma.

## Recorrido sugerido para la demostración

1. Abrir la portada y explicar que hay dos roles.
2. Entrar con una cuenta de comprador preparada por el equipo.
3. Mostrar catálogo y categorías; aclarar que los productos visibles vienen de
   la base de datos.
4. Abrir un producto, guardarlo en favoritos y añadirlo al carrito.
5. Mostrar las validaciones de cantidad/stock y avanzar al checkout.
6. En modo demo, elegir aprobado o rechazado y explicar expresamente que no se
   hace un cargo real.
7. Mostrar el pedido en el perfil o en “Mis pedidos”, su comprobante y el
   rastreo manual.
8. Entrar con una cuenta de proveedor preparada por el equipo; mostrar
   dashboard, producto y progreso del pedido.
9. Abrir notificaciones y el chat. Aclarar que el chat usa respuestas y
   productos de muestra.

Antes de la exposición, el equipo debe preparar cuentas y productos de prueba,
confirmar que la base publicada está disponible y decidir si la demostración
usará `demo`. No mostrar secretos ni valores de configuración en pantalla.

## Historia del desarrollo del proyecto

La secuencia siguiente combina mensajes de commits y fechas de las carpetas de
migración. El nombre de un commit es evidencia del cambio registrado, pero no
explica por sí solo la motivación del equipo.

| Fecha | Hito documentado | Evidencia |
|---|---|---|
| 2026-02-27 | Se crea la base del proyecto Next.js. | Commit `92d5cef`, “Initial commit from Create Next App”. |
| 2026-02-28 a 2026-03-05 | Se agregan página informativa/bienvenida y pantallas de login, registro y cambio de contraseña. | Commits `5c1acda` (2026-02-28) y `d038934` (2026-03-05). |
| 2026-03-07 a 2026-03-09 | Aparecen favoritos y carrito. En snapshots históricos hay uso de `localStorage` para favoritos e historial; la implementación antigua de productos también aparece en navegador más adelante. | Commits `a918fc0` (2026-03-07) y `03c9393` (2026-03-09). |
| 2026-03-31 | Se registra un commit de chatbot y otro de perfil/configuración. | Commits `f050acb` y `aba69c5`. |
| 2026-04-03 a 2026-04-11 | Se agregan dashboard y gestión/alta de productos; commits de esa etapa también mencionan responsive. En `2cadaa0` hay persistencia de productos de gestión con la clave local `productos_dixema`. | Commits `756aba6` (2026-04-03) y `2cadaa0` (2026-04-11). |
| 2026-06-25 | Se registra trabajo de diseño de notificaciones y Navbar. | Commit `de89788`. |
| 2026-08-04, registrado en migraciones; 2026-08-16 en Git | Aparecen migraciones iniciales de PostgreSQL y un commit de integración de Docker, base de datos y Prisma. | Migraciones `20260804175625_init` y `20260804181946_sync_app_routes`; commit `71d3623` (2026-08-16). |
| 2026-11-25 | Se documentan seguridad, carrito asociado a sesión, variantes y seed de categorías. | Commit `767ab9a`, “Seguridad, carrito por sesión, variantes de producto y seed de categorías”; migración `20261125000000_sync_drift`. |
| 2026-11-26 | Se agregan subida de imágenes con Cloudinary y flujos de creación/gestión de productos con Prisma; se incorporan campos de variantes. | Commits `8eecdf7`, `388ae8a` y `9826d24`; migración `20261126043313_add_product_variants`. |
| 2026-11-27 | Se crea checkout con pedido pendiente e importes del servidor y se registra integración de Mercado Pago con Orders API y webhook. | Commits `05530ae` y `b6c4159`; migraciones `20261127010317_real_checkout` y `20261127170000_mercadopago_orders`. Un commit describe la migración del checkout como pendiente de aplicar. |
| 2026-11-28 | Se ajusta la generación de Prisma Client para el despliegue y se registra la creación diferida de Resend. | Commits `69cb61d` y `e9ef8bd`. |
| 2026-11-29 | Se registran comprobante/rastreo, avance de pedidos del proveedor, dashboard conectado a datos reales, rediseño de perfiles/notificaciones y responsive móvil. También hay commits sobre Resend. | Commits `18fa0e3`, `77e5636`, `c499767`, `d191085`, `cfb405a`, `5d98097` y `be910df`. |

### Evolución de las migraciones

- `20260804175625_init`: tablas iniciales de usuario, producto y niveles
  mayoristas.
- `20260804181946_sync_app_routes`: estructura ampliada con roles, empresas,
  direcciones, categorías, carrito, favoritos, notificaciones, pedidos,
  cotizaciones y modelos de conversaciones/mensajes.
- `20261125000000_sync_drift`: incorpora `PasswordResetToken` y una tabla
  técnica `playing_with_neon`.
- `20261126043313_add_product_variants`: agrega medidas, colores y modelos a
  productos.
- `20261127010317_real_checkout`: agrega datos de envío, dirección activa,
  RFC/factura solicitada y seguimiento del pedido.
- `20261127170000_mercadopago_orders`: agrega datos de orden y estado de pago
  de Mercado Pago.

La existencia de estos archivos no demuestra que todas las migraciones estén
aplicadas en la rama publicada. Según el equipo, se aplican manualmente.

### Nota sobre los primeros datos locales

`src/datac/products.js` contiene productos y categorías de muestra y sigue
siendo importado por el chat, no por el catálogo actual. El historial Git
confirma usos antiguos de `localStorage` para favoritos/historial y para la
lista local de productos de gestión. La instrucción del equipo también
describe el carrito inicial como guardado en `localStorage`, pero en los
snapshots consultados no encontré evidencia clara de esa persistencia
específica del carrito. Confirmar ese detalle antes de afirmarlo:
[POR CONFIRMAR POR EL EQUIPO].

## Qué es real y qué es demo

| Módulo | Estado | Explicación en una línea |
|---|---|---|
| Registro de compradores | Real, con limitaciones | Crea cuenta en la base; algunos campos del formulario no se guardan y Google no está conectado. |
| Registro de proveedores | Real | Crea proveedor y empresa vinculada en la base. |
| Inicio de sesión | Real, con limitaciones | Correo y contraseña crean sesión; Google no autentica. |
| Recuperación con Resend | Implementada; envío depende de configuración | El token se valida en servidor; la entrega del correo depende del dominio/configuración de Resend. |
| Catálogo y categorías | Reales, desde base | Productos/categorías vienen de Prisma; el catálogo de inicio excluye stock cero. |
| Carrito y favoritos | Reales, desde base | Se guardan por comprador en PostgreSQL; precios se recalculan en servidor. |
| Cotizaciones | No implementadas | Solo están sus modelos de datos; no hay pantalla ni flujo de usuario. |
| Pedidos | Real | Se guardan en la base y pasan por estados compartidos del pedido. |
| Pago | Demo para la exposición; integración real en código | En demo no hay cargo; Mercado Pago requiere habilitar y configurar el flujo de producción. |
| Rastreo | Real pero manual | Proveedor captura paquetería y guía; no hay consulta automática al transportista. |
| Comprobante | Real, no fiscal | Muestra datos del pedido; no emite CFDI. |
| Notificaciones | Reales, desde base | Se guardan y las acciones validan rol/propietario; la insignia global del Navbar es fija. |
| Perfil y empresa | Reales, con limitaciones | Datos editables se guardan; no existe aprobación de empresas desde un panel ADMIN. |
| Chat | Demo local | Usa respuestas y productos de muestra; no persiste ni usa los modelos de mensajes. |
| Base de datos | Implementada en código | Prisma/PostgreSQL y migraciones están en el repo; conexión y estado publicado no se verificaron. |
| Seguridad | Implementada en código | Hay sesión firmada y controles por rol/propiedad; no equivale a una auditoría de seguridad. |
| Despliegue | Reportado por el equipo | Vercel/GitHub y Neon se reportan activos; el código contiene Docker, pero no se comprobó el despliegue. |

## Glosario

1. **B2B:** comercio entre empresas, en lugar de una compra dirigida
   exclusivamente a consumidores individuales.
2. **App Router:** sistema de Next.js que organiza páginas y rutas a partir de
   carpetas.
3. **TypeScript:** JavaScript con tipos que ayudan a detectar errores antes de
   ejecutar la aplicación.
4. **Server Component:** componente que prepara contenido en el servidor,
   donde puede consultar datos privados.
5. **Client Component:** componente que se ejecuta en el navegador y puede
   responder a clics y cambios de pantalla.
6. **Server Action:** función del servidor que una pantalla puede llamar para
   realizar una operación.
7. **ORM:** herramienta que permite consultar una base de datos usando modelos
   del lenguaje de programación; Prisma es el ORM del proyecto.
8. **PostgreSQL:** sistema de base de datos relacional que organiza datos en
   tablas relacionadas.
9. **Migración:** archivo versionado que describe un cambio en la estructura
   de la base de datos.
10. **Seed:** carga inicial de datos, como las categorías predeterminadas.
11. **JWT:** token firmado que contiene datos de sesión y permite verificar
   que no fueron alterados.
12. **Hash:** resultado irreversible usado para comprobar una contraseña sin
   guardarla en texto legible.
13. **Webhook:** aviso HTTP que un servicio externo envía al sistema cuando
   cambia un evento, como el resultado de un pago.
14. **Idempotencia:** propiedad por la que repetir la misma confirmación no
   vuelve a aplicar el mismo efecto, por ejemplo descontar stock dos veces.
15. **CFDI:** comprobante fiscal digital emitido conforme a los requisitos
   fiscales de México; Dixema no lo emite.

## Dudas marcadas para confirmar con el equipo

- Motivos de selección de tecnologías y decisiones de diseño que no aparecen
  en el código o en mensajes de Git: Next.js/TypeScript, Prisma/Neon,
  Cloudinary, Resend, Mercado Pago, Vercel y Docker.
- Si el carrito de la versión inicial persistía realmente en `localStorage`;
  el historial consultado confirma otros usos locales, pero no ese detalle.
- Razón del límite de 12 productos en la portada y de mantener 15 categorías
  fijas.
- Razón de compartir una acción de login entre roles, del estado global en
  pedidos con varios proveedores y de no incluir aprobación de empresas.
- Razón de no emitir CFDI dentro del sistema y del alcance actual del chat.
- Fecha del primer despliegue, URL pública y estado actual de Vercel/Neon; el
  equipo reporta que existen, pero no se verificaron desde el repositorio.
- Comparación exacta entre la aplicación Flutter y las pantallas web; el
  código Flutter no está incluido aquí.

