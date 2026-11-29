# Inventario funcional de Dixema

## Alcance y criterio

Inventario estático del código fuente disponible en el repositorio. No se
consultó una base de datos en ejecución, servicios externos ni un despliegue.
No se ejecutaron npm, build ni Prisma. Por ello, que una función esté
implementada no confirma que sus servicios externos estén configurados o que
las migraciones se hayan aplicado en un entorno concreto.

Los estados describen la implementación encontrada:

- **Completo (usa base de datos):** el flujo principal consulta o persiste
  datos con Prisma.
- **Parcial:** existe una parte funcional, pero faltan capacidades del módulo,
  una integración o la confirmación de su operación externa.
- **Demo o simulado:** UI o comportamiento local sin persistencia/servicio real.
- **Solo existe en el modelo de datos, sin pantalla:** hay modelo Prisma, pero
  no se encontró pantalla ni flujo de aplicación que lo implemente.
- **No existe:** no se encontró ruta o funcionalidad implementada.

Los enlaces apuntan a los archivos del repositorio. No se incluyen valores de
variables de entorno ni secretos.

## 1. Sitio público y cuentas

| Módulo | Rutas, pantallas, acciones y archivos | Estado real | Rol | Evidencia y límites |
|---|---|---|---|---|
| Portada y elección de cuenta | `/` — [page.tsx](../src/app/page.tsx), [page.module.css](../src/app/page.module.css); `/bienvenida` — [page.tsx](../src/app/bienvenida/page.tsx), [bienvenida.css](../src/app/bienvenida/bienvenida.css) | Demo o simulado | Ambos | Portada y selector de comprador/proveedor son contenido estático. La portada enlaza a `/bienvenida`; esta enlaza a los logins. No hay acciones de servidor en estas pantallas. |
| Registro de comprador | `/registro_usuario` — [page.tsx](../src/app/registro_usuario/page.tsx), [registro_usuario.css](../src/app/registro_usuario/registro_usuario.css); `registerBuyer` — [auth.ts](../src/actions/auth.ts) | Parcial | Comprador | `registerBuyer` consulta y crea `User`, guarda el hash de contraseña y abre sesión. El formulario también recoge región, país y dirección, pero la acción solo persiste nombre, correo, contraseña y teléfono. El botón de Google no tiene flujo de autenticación conectado. |
| Login de comprador | `/login_usuario` — [page.tsx](../src/app/login_usuario/page.tsx), [login_usuario.css](../src/app/login_usuario/login_usuario.css); `loginUser` y `createSession` — [auth.ts](../src/actions/auth.ts), [session.ts](../src/lib/session.ts) | Parcial | Comprador | `loginUser` valida credenciales contra `User` y crea sesión; el formulario redirige a `/iniciousuarios`. La acción común no recibe un rol esperado; el control de acceso de destino lo hace el proxy. El botón de Google no tiene integración conectada. |
| Registro de proveedor | `/registro_proveedor` — [page.tsx](../src/app/registro_proveedor/page.tsx), [registro_proveedor.css](../src/app/registro_proveedor/registro_proveedor.css); `registerSeller` — [auth.ts](../src/actions/auth.ts) | Completo (usa base de datos) | Proveedor | `registerSeller` crea `Company` y su `User` con rol `SELLER`, vincula ambos y crea sesión. No se encontró un paso de aprobación administrativa. |
| Login de proveedor | `/login_proveedor` — [page.tsx](../src/app/login_proveedor/page.tsx), [login_proveedor.css](../src/app/login_proveedor/login_proveedor.css); `loginUser` — [auth.ts](../src/actions/auth.ts) | Parcial | Proveedor | Usa el login común y redirige a `/gestion_producto`; el proxy restringe esa ruta a `SELLER`. No hay OAuth de Google conectado. |
| Recuperación de contraseña | `/olvide_contrasena`, `/codigo_verificacion`, `/cambiar_contrasena` — sus `page.tsx` y CSS en `src/app/`; `requestPasswordReset`, `verifyPasswordResetCode`, `updatePassword`, `getResend` — [auth.ts](../src/actions/auth.ts); selección de rol — [password-recovery-role.ts](../src/lib/password-recovery-role.ts) | Completo (usa base de datos) | Ambos | El flujo guarda un código de seis dígitos en `PasswordResetToken`, con caducidad de 15 minutos, envía correo mediante Resend y valida el código en servidor antes de cambiar la contraseña. El rol `usuario`/`proveedor` decide el destino de regreso. La disponibilidad real de Resend no está confirmada. |
| Cierre de sesión | `logoutUser` — [auth.ts](../src/actions/auth.ts); acción antigua `handleLogout` — [actions.js](../src/app/actions.js); controles en [Navbar.jsx](../src/componentes/Navbar.jsx) y pantallas de perfil | Parcial | Ambos | `logoutUser` elimina la cookie `session` y redirige al login indicado. También existe `handleLogout`, que elimina `session_token`; no se encontró un uso activo de esa función en la navegación actual. |

## 2. Compra y catálogo del comprador

| Módulo | Rutas, pantallas, acciones y archivos | Estado real | Rol | Evidencia y límites |
|---|---|---|---|---|
| Catálogo de inicio | `/iniciousuarios` — [page.tsx](../src/app/iniciousuarios/page.tsx), [iniciousuarios-client.tsx](../src/app/iniciousuarios/iniciousuarios-client.tsx), [iniciousuarios.module.css](../src/app/iniciousuarios/iniciousuarios.module.css) | Completo (usa base de datos) | Comprador | El Server Component consulta productos activos con stock mayor que cero, ordenados por fecha y limitados a 12; consulta `Category` y calcula conteos con `groupBy`. El cliente muestra las tarjetas, detalle/modal y acciones de favoritos. Las imágenes de categoría se asignan con un mapa estático por slug/nombre. |
| Categorías y búsqueda de catálogo | `/categorias` — [page.tsx](../src/app/categorias/page.tsx), [categorias-client.tsx](../src/app/categorias/categorias-client.tsx), [categorias.module.css](../src/app/categorias/categorias.module.css) | Completo (usa base de datos) | Comprador | Consulta productos, categorías, niveles `WholesaleTier` y conteos de productos activos. El cliente filtra/muestra productos y llama `addToFavorites` y `addToCart`. Los conteos consideran `isActive`, no exigen stock positivo. |
| Carrito | `/carrito` — [page.tsx](../src/app/carrito/page.tsx), [carrito-client.tsx](../src/app/carrito/carrito-client.tsx), [carrito.module.css](../src/app/carrito/carrito.module.css); `agregarAlCarrito`, `cambiarCantidad`, `quitarDelCarrito`, `obtenerCarrito` — [cart.ts](../src/actions/cart.ts); estado compartido — [ShopContext.tsx](../src/context/ShopContext.tsx) | Completo (usa base de datos) | Comprador | El carrito persiste en `Cart`/`CartItem`; las acciones comprueban rol, producto activo, cantidad mínima y stock, y calculan precio por nivel mayorista. |
| API de carrito | `GET` y `POST /api/cart` — [route.ts](../src/app/api/cart/route.ts) | Parcial | Comprador | Valida sesión/rol y delega en acciones del carrito. No se encontró una llamada a `/api/cart` desde el cliente actual; la UI usa `ShopContext` y Server Actions. |
| Favoritos | `/favoritos` — [page.tsx](../src/app/favoritos/page.tsx), [favoritos-client.tsx](../src/app/favoritos/favoritos-client.tsx), [favoritos.module.css](../src/app/favoritos/favoritos.module.css); `toggleFavorito`, `obtenerFavoritos` — [cart.ts](../src/actions/cart.ts) | Completo (usa base de datos) | Comprador | Persiste en `Favorite`, asociado al usuario; solo lista productos activos. Se comparte estado mediante `ShopProvider`. |
| Cotizaciones | Sin ruta de cotización encontrada. `QuoteRequest`, `QuoteItem` — [schema.prisma](../prisma/schema.prisma); limpieza de `quoteItem` al eliminar productos — [productos.ts](../src/actions/productos.ts) | Solo existe en el modelo de datos, sin pantalla | Comprador y proveedor en el modelo | El esquema contempla solicitudes, artículos, estados y relación opcional con pedido, pero no se encontró acción que cree, cotice, acepte o rechace solicitudes ni pantalla para ello. La eliminación de productos solo limpia artículos de cotización existentes. |
| Checkout y creación de pedidos | `/forma_de_pago` — [page.tsx](../src/app/forma_de_pago/page.tsx), [checkout-client.tsx](../src/app/forma_de_pago/checkout-client.tsx); `obtenerDatosCheckout`, `crearPedido` — [checkout.ts](../src/actions/checkout.ts) | Completo (usa base de datos) | Comprador | Lee carrito y direcciones, valida propiedad de la dirección, cantidades, mínimo y stock, calcula subtotal, envío e IVA y crea `Order`/`OrderItem` en transacción. El coste predeterminado de envío es por proveedor; puede configurarse por entorno. |
| Pago | Modo demo y Mercado Pago en `/forma_de_pago` y `/pedido/[id]/resultado`; `simularPago` — [checkout.ts](../src/actions/checkout.ts); confirmación — [orders.ts](../src/lib/orders.ts), función `confirmarPedido`; configuración — [payment-mode.ts](../src/lib/payment-mode.ts), [mercadopago.ts](../src/lib/mercadopago.ts); webhook — [route.ts](../src/app/api/webhooks/mercadopago/route.ts) | Parcial | Comprador | `PAYMENT_MODE=demo` permite simular aprobación/rechazo sin cobro; si no vale `demo`, el código selecciona Mercado Pago. El flujo real crea una orden de pago y procesa webhook firmado, valida monto/referencia y confirma el pedido. `confirmarPedido` cambia el estado en transacción, descuenta stock, vacía el carrito y notifica a los proveedores. La configuración y funcionamiento de credenciales/webhook en producción no están confirmados. |
| Pedidos del comprador | `/mis_pedidos` — [page.tsx](../src/app/mis_pedidos/page.tsx), [mis_pedidos.module.css](../src/app/mis_pedidos/mis_pedidos.module.css); detalle `/pedido/[id]` — [page.tsx](../src/app/pedido/[id]/page.tsx), [comprobante-client.tsx](../src/app/pedido/[id]/comprobante-client.tsx) | Completo (usa base de datos) | Comprador | Lista pedidos propios y muestra el detalle del pedido, importes, artículos, dirección y estado. Ambas pantallas buscan por `buyerId`; un pedido ajeno no se entrega. |
| Rastreo | `/pedido/[id]/rastreo` — [page.tsx](../src/app/pedido/[id]/rastreo/page.tsx), [rastreo-client.tsx](../src/app/pedido/[id]/rastreo/rastreo-client.tsx); progresión del proveedor — [ventas-mayoreo.ts](../src/actions/ventas-mayoreo.ts) | Parcial | Ambos | El proveedor guarda paquetería, guía y fecha de envío; el comprador ve esos datos. No se encontró integración directa con APIs de paqueterías para consultar eventos de transporte. |
| Resultado del pago | `/pedido/[id]/resultado` — [page.tsx](../src/app/pedido/[id]/resultado/page.tsx), [demo-payment-controls.tsx](../src/app/pedido/[id]/resultado/demo-payment-controls.tsx), [result-refresh.tsx](../src/app/pedido/[id]/resultado/result-refresh.tsx) | Completo (usa base de datos) | Comprador | Lee el pedido del usuario y muestra estado aprobado/pendiente/rechazado. En demo ofrece controles de simulación para pedidos pendientes; en Mercado Pago actualiza la vista mientras espera confirmación. |
| Comprobante | `/pedido/[id]` — [page.tsx](../src/app/pedido/[id]/page.tsx), [comprobante-client.tsx](../src/app/pedido/[id]/comprobante-client.tsx) | Completo (usa base de datos) | Comprador | Presenta comprobante/resumen basado en el pedido y ofrece copiar el resumen y navegar al rastreo. No se encontró generación de factura fiscal; el pedido solo conserva el indicador y RFC solicitados. |

## 3. Proveedor y operación de tienda

| Módulo | Rutas, pantallas, acciones y archivos | Estado real | Rol | Evidencia y límites |
|---|---|---|---|---|
| Dashboard del proveedor | `/dashboard` — [page.tsx](../src/app/dashboard/page.tsx), [dashboard-client.tsx](../src/app/dashboard/dashboard-client.tsx), [dashboard.css](../src/app/dashboard/dashboard.css) | Completo (usa base de datos) | Proveedor | Consulta productos de la empresa, pedidos que contienen sus productos, ventas del mes, pedidos nuevos, compradores, stock crítico y actividad reciente. El Server Component exige sesión `SELLER`. |
| Administración de productos | `/gestion_producto` — [page.tsx](../src/app/gestion_producto/page.tsx), [gestion_producto-client.tsx](../src/app/gestion_producto/gestion_producto-client.tsx), [gestion_producto.css](../src/app/gestion_producto/gestion_producto.css); `actualizarStock`, `eliminarProducto` — [productos.ts](../src/actions/productos.ts) | Parcial | Proveedor | Lista productos activos de la empresa y permite actualizar stock y retirar/eliminar productos. No se encontró una acción/pantalla para editar título, descripción, precio, categoría o variantes después de crear. |
| Alta de producto | `/nuevo_producto` — [page.tsx](../src/app/nuevo_producto/page.tsx), [nuevo_producto.css](../src/app/nuevo_producto/nuevo_producto.css); `obtenerCategorias`, `crearProducto` — [productos.ts](../src/actions/productos.ts); `POST /api/upload-image` — [route.ts](../src/app/api/upload-image/route.ts) | Completo (usa base de datos) | Proveedor | Carga categorías, recoge datos/precios/stock/variantes, sube imagen y crea el producto y posible nivel mayorista en Prisma. La acción comprueba que la cuenta sea proveedor y que la imagen esté en Cloudinary. |
| Progreso de pedidos del proveedor | `advanceSupplierOrder` — [ventas-mayoreo.ts](../src/actions/ventas-mayoreo.ts), invocada desde [dashboard-client.tsx](../src/app/dashboard/dashboard-client.tsx) | Completo (usa base de datos) | Proveedor | Avanza `PAYMENT_CONFIRMED → PROCESSING → SHIPPED → DELIVERED`; al enviar exige paquetería y número de guía, valida que el pedido contenga productos de la empresa y crea notificación para el comprador. |
| Perfil y empresa del proveedor | `/profile_proveedor` — [page.tsx](../src/app/profile_proveedor/page.tsx), [profile_proveedor-client.tsx](../src/app/profile_proveedor/profile_proveedor-client.tsx), [profile_proveedor.module.css](../src/app/profile_proveedor/profile_proveedor.module.css); `actualizarEmpresa` — [profile-proveedor.ts](../src/actions/profile-proveedor.ts) | Parcial | Proveedor | Lee y actualiza datos de usuario/empresa, RFC, descripción, sitio web y logo; muestra productos y pedidos recientes. `Company.isVerified` se lee, pero no se encontró una acción o panel que verifique empresas. El teléfono se guarda en `User`, no en `Company`. |
| Notificaciones del proveedor | `/notificacionesprovedor` — [page.tsx](../src/app/notificacionesprovedor/page.tsx); lista compartida — [notificaciones-list.tsx](../src/componentes/notificaciones/notificaciones-list.tsx), [notificaciones-list.module.css](../src/componentes/notificaciones/notificaciones-list.module.css); acciones en [notificaciones.ts](../src/actions/notificaciones.ts) | Completo (usa base de datos) | Proveedor | Lee notificaciones por el ID de sesión y rol `SELLER`; usa acciones compartidas para marcar como leída, marcar todas y eliminar. Las acciones vuelven a verificar rol y propiedad del registro. |

## 4. Funcionalidades compartidas, APIs e interfaz

| Módulo | Rutas, pantallas, acciones y archivos | Estado real | Rol | Evidencia y límites |
|---|---|---|---|---|
| Perfil del comprador y direcciones | `/perfilusuario` — [page.tsx](../src/app/perfilusuario/page.tsx), [perfilusuario-client.tsx](../src/app/perfilusuario/perfilusuario-client.tsx), [perfilusuario.module.css](../src/app/perfilusuario/perfilusuario.module.css); `actualizarPerfil`, `crearDireccion`, `reemplazarDireccion`, `eliminarDireccion` — [perfilusuario.ts](../src/actions/perfilusuario.ts) | Completo (usa base de datos) | Comprador | Lee datos, tres pedidos recientes, direcciones activas y productos recomendados. Las acciones validan rol/propiedad; la edición reemplaza la dirección anterior y el borrado se convierte en desactivación si hay pedidos vinculados. |
| Notificaciones compartidas | `/notificaciones` y `/notificacionesprovedor`; `marcarLeida`, `marcarTodasLeidas`, `eliminarNotificacion` — [notificaciones.ts](../src/actions/notificaciones.ts); categorías/URLs seguras — [notification-links.ts](../src/lib/notification-links.ts) | Completo (usa base de datos) | Ambos | Las pantallas consultan hasta 100 notificaciones del usuario. La acción valida el rol solicitado y modifica solo notificaciones de ese usuario; las rutas destino se filtran por rol. |
| Chat flotante | Widget global en [layout.tsx](../src/app/layout.tsx); [ChatWidget.tsx](../src/app/chat/components/ChatWidget.tsx), [ChatWindow.tsx](../src/app/chat/components/ChatWindow.tsx), [usechat.ts](../src/app/chat/hooks/usechat.ts), [chatdata.ts](../src/app/chat/utils/chatdata.ts) | Demo o simulado | Ambos | Responde en cliente con reglas/palabras clave, temporizador y estado React; no usa API ni persiste conversaciones. Hay modelos `Conversation`/`Message`, pero no se conectan al widget. No existe `src/app/chat/page.tsx`; la ruta `/chat` está mencionada en el proxy, pero no tiene pantalla. |
| Navegación compartida | [Navbar.jsx](../src/componentes/Navbar.jsx), [Footer.jsx](../src/componentes/Footer.jsx), estilos compartidos desde `iniciousuarios.module.css`; [ShopContext.tsx](../src/context/ShopContext.tsx) | Parcial | Principalmente comprador; algunos componentes son globales | `ShopProvider` carga carrito y favoritos desde acciones de base de datos. Navbar muestra el conteo de favoritos, pero el distintivo de notificaciones está fijado en `0`. El Footer se utiliza en el catálogo de inicio; su formulario de contacto cancela el submit y los enlaces informativos están deshabilitados. |
| API de imágenes | `POST /api/upload-image` — [route.ts](../src/app/api/upload-image/route.ts); `uploadImage` — [cloudinary.ts](../src/lib/cloudinary.ts); configuración de imagen remota — [next.config.ts](../next.config.ts) | Parcial | Proveedor y ADMIN | Requiere sesión y rol de proveedor/admin. Valida tamaño máximo de 5 MB, tipo y firma JPG/PNG/WEBP y sube a Cloudinary. La disponibilidad/configuración del servicio externo no está confirmada. |

## 5. Seguridad, persistencia y modelos

| Módulo | Rutas, pantallas, acciones y archivos | Estado real | Rol | Evidencia y límites |
|---|---|---|---|---|
| Sesiones y control de rutas | [session.ts](../src/lib/session.ts), [proxy.ts](../src/proxy.ts), comprobaciones en Server Components y acciones | Parcial | Ambos; `ADMIN` aparece en el tipo | La sesión se firma/verifica con JOSE, expira en siete días y usa cookie `HttpOnly`, `SameSite=Lax` y `Secure` en producción. El proxy separa rutas de comprador/proveedor y redirige roles no permitidos; acciones sensibles también validan usuario/propiedad. La operación real depende de configuración segura de sesión, no verificada aquí. |
| Administración | Enum `Role` y `SessionPayload` en [schema.prisma](../prisma/schema.prisma) y [session.ts](../src/lib/session.ts); carga de imagen permite `ADMIN` en [route.ts](../src/app/api/upload-image/route.ts) | Parcial | Ninguno como usuario de interfaz | Existe el rol y una autorización puntual de API; no se encontró registro, login dedicado, panel, rutas administrativas ni acciones de moderación/verificación. |
| Panel administrativo | No se encontró ruta, pantalla ni acción administrativa | No existe | Ninguno | El rol `ADMIN` está en el modelo y puede usar el endpoint de imagen, pero no se encontró un panel ni flujos para administrar usuarios, productos, cotizaciones o verificaciones. |
| Base de datos y cliente Prisma | Modelos en [schema.prisma](../prisma/schema.prisma), singleton en [prisma.ts](../src/lib/prisma.ts) | Completo (usa base de datos) | Ambos | El datasource es PostgreSQL y el cliente de aplicación es Prisma. Las páginas/acciones descritas arriba consultan y escriben en la base. No se verificó conexión ni estado de datos en un entorno activo. |
| Migraciones y seed | `prisma/migrations/` y [seed.ts](../prisma/seed.ts) | Parcial | Ninguno | Hay seis migraciones versionadas: `20260804175625_init`, `20260804181946_sync_app_routes`, `20261125000000_sync_drift`, `20261126043313_add_product_variants`, `20261127010317_real_checkout` y `20261127170000_mercadopago_orders`. El seed hace upsert de categorías; no crea productos de muestra. No se confirmó que las migraciones estén aplicadas a una base. |
| Modelos usados por flujos activos | `User`, `Company`, `Address`, `Category`, `Product`, `WholesaleTier`, `Favorite`, `Cart`, `CartItem`, `Notification`, `Order`, `OrderItem`, `PasswordResetToken` — [schema.prisma](../prisma/schema.prisma) | Completo (usa base de datos) | Ambos | Estos modelos tienen consultas/escrituras en páginas, acciones, API o procesos de pago. `Product` también enlaza variantes mayoristas y artículos de pedido/carrito/favoritos. |
| Modelos sin flujo de aplicación encontrado | `QuoteRequest`, `QuoteItem`, `Conversation`, `ConversationParticipant`, `Message`, `VerificationToken`, `playing_with_neon` — [schema.prisma](../prisma/schema.prisma) | Solo existe en el modelo de datos, sin pantalla | Ninguno en una UI implementada | No se encontraron pantallas/acciones que gestionen estos modelos. `QuoteItem` solo aparece en limpieza al eliminar un producto; los modelos de conversación no están conectados al chat local. |

## 6. Datos de muestra, imágenes y despliegue

| Módulo | Rutas, pantallas, acciones y archivos | Estado real | Rol | Evidencia y límites |
|---|---|---|---|---|
| `src/datac` | [products.js](../src/datac/products.js) | Demo o simulado | Ninguno para el catálogo; el chat lo consume | Contiene productos y categorías estáticos de muestra. La única importación encontrada es desde `chatdata.ts`; las páginas principales de catálogo consultan Prisma. |
| Imágenes estáticas | `public/img/`, `public/images/`; mapas de imágenes en [iniciousuarios/page.tsx](../src/app/iniciousuarios/page.tsx) y [categorias/page.tsx](../src/app/categorias/page.tsx) | Parcial | Ambos | Hay assets locales para marca, landing, avatares y categorías. Los productos guardan una lista de URLs; las subidas nuevas usan Cloudinary. No se encontró una pantalla para administrar/borrar archivos de imagen. |
| Despliegue y ejecución | [Dockerfile](../Dockerfile), [docker-compose.yml](../docker-compose.yml), [package.json](../package.json), [next.config.ts](../next.config.ts), [README.md](../README.md) | Parcial | Ninguno | Hay scripts `dev`, `build` y `start`, imagen Docker multi-stage y servicio Compose que expone el puerto 3000. README describe Mercado Pago y enlaza guía general de Vercel. No se confirmó un despliegue activo; no se encontraron workflows de CI en `.github`. La configuración de servicios/variables en el entorno de despliegue queda no confirmada. |

## 7. Rutas existentes, legacy y ausentes

- Rutas principales del comprador: `/iniciousuarios`, `/categorias`,
  `/carrito`, `/favoritos`, `/forma_de_pago`, `/mis_pedidos`,
  `/pedido/[id]`, `/pedido/[id]/rastreo`, `/pedido/[id]/resultado`,
  `/notificaciones`, `/perfilusuario`.
- Rutas principales del proveedor: `/dashboard`, `/gestion_producto`,
  `/nuevo_producto`, `/profile_proveedor`, `/notificacionesprovedor`.
- Rutas públicas de cuenta: `/login_usuario`, `/registro_usuario`,
  `/login_proveedor`, `/registro_proveedor`, `/olvide_contrasena`,
  `/codigo_verificacion`, `/cambiar_contrasena`.
- APIs encontradas: `/api/cart`, `/api/upload-image` y
  `/api/webhooks/mercadopago`.
- `/profile` — [page.tsx](../src/app/profile/page.tsx) existe como pantalla
  estática antigua con textos y enlaces vacíos; no consulta Prisma ni usa una
  acción de perfil.
- No se encontró página `/chat`, aunque el proxy incluye la ruta.
- La pantalla `/chat` como conversación/página completa: **No existe**; el widget
  flotante se documenta por separado como demo local.
- El proxy también declara `/mis-compras` y `/dashboard_proveedor`, pero no se
  encontraron páginas para esas rutas.
- No se encontró una pantalla dedicada de detalle de producto: el detalle se
  presenta como interfaz/modal desde las páginas de catálogo.
- El formulario de contacto del Footer y los botones de Google no tienen un
  flujo de backend/OAuth conectado.

