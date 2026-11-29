"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Camera,
  ChevronRight,
  CreditCard,
  Globe,
  Headphones,
  History,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Shield,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { logoutUser } from "@/actions/auth";
import {
  actualizarPerfil,
  crearDireccion,
  eliminarDireccion,
  reemplazarDireccion,
} from "@/actions/perfilusuario";
import styles from "./perfilusuario.module.css";

type OrderStatus =
  | "PENDING"
  | "PAYMENT_CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

type AddressView = {
  id: string;
  street: string;
  numExt: string;
  numInt: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
};

type AddressFormValues = {
  street: string;
  numExt: string;
  numInt: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
};

export type PerfilUsuarioData = {
  user: { name: string; email: string; phone: string };
  orders: Array<{
    id: string;
    orderNumber: string;
    status: OrderStatus;
    total: string;
    date: string;
  }>;
  addresses: AddressView[];
  recommendedProducts: Array<{
    id: string;
    title: string;
    image: string | null;
    companyName: string;
    price: string;
  }>;
};

const emptyAddress: AddressFormValues = {
  street: "",
  numExt: "",
  numInt: "",
  neighborhood: "",
  city: "",
  state: "",
  zipCode: "",
};

const orderStatuses: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  PENDING: { label: "Pendiente de pago", className: "statusPending" },
  PAYMENT_CONFIRMED: { label: "Confirmado", className: "statusBlue" },
  PROCESSING: { label: "En preparación", className: "statusBlue" },
  SHIPPED: { label: "En camino", className: "statusBlue" },
  DELIVERED: { label: "Entregado", className: "statusSuccess" },
  CANCELLED: { label: "Cancelado", className: "statusError" },
};

type Feedback = { kind: "success" | "error" | "info"; message: string };

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toLocaleUpperCase("es-MX") || "?"
  );
}

export default function PerfilUsuarioClient({
  initialData,
}: {
  initialData: PerfilUsuarioData;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"resumen" | "configuracion">(
    "resumen",
  );
  const [name, setName] = useState(initialData.user.name);
  const [phone, setPhone] = useState(initialData.user.phone);
  const [addresses, setAddresses] = useState(initialData.addresses);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] =
    useState<AddressFormValues>(emptyAddress);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [paymentInfoOpen, setPaymentInfoOpen] = useState(false);

  useEffect(() => {
    setName(initialData.user.name);
    setPhone(initialData.user.phone);
  }, [initialData.user.name, initialData.user.phone]);

  useEffect(() => {
    setAddresses(initialData.addresses);
  }, [initialData.addresses]);

  const notify = (kind: Feedback["kind"], message: string) => {
    setFeedback({ kind, message });
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingProfile(true);
    setFeedback(null);

    try {
      const result = await actualizarPerfil({ nombre: name, telefono: phone });
      if (!result.success) {
        notify("error", result.error);
        return;
      }

      notify("success", "Tu información se actualizó correctamente.");
      router.refresh();
    } finally {
      setIsSavingProfile(false);
    }
  };

  const beginAddressForm = (address?: AddressView) => {
    setEditingAddressId(address?.id ?? null);
    setAddressForm(
      address
        ? {
            street: address.street,
            numExt: address.numExt,
            numInt: address.numInt ?? "",
            neighborhood: address.neighborhood,
            city: address.city,
            state: address.state,
            zipCode: address.zipCode,
          }
        : emptyAddress,
    );
    setAddressFormOpen(true);
    setFeedback(null);
    window.setTimeout(
      () =>
        document
          .getElementById("buyer-address-form")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      0,
    );
  };

  const handleAddressSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingAddress(true);
    setFeedback(null);

    try {
      const result = editingAddressId
        ? await reemplazarDireccion(editingAddressId, addressForm)
        : await crearDireccion(addressForm);

      if (!result.success) {
        notify("error", result.error);
        return;
      }

      setAddressFormOpen(false);
      setEditingAddressId(null);
      setAddressForm(emptyAddress);
      notify(
        "success",
        editingAddressId
          ? "Se guardó la nueva dirección y la anterior quedó inactiva."
          : "La dirección se agregó correctamente.",
      );
      router.refresh();
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!window.confirm("¿Deseas eliminar esta dirección de tu cuenta?")) return;

    setFeedback(null);
    const result = await eliminarDireccion(addressId);
    if (!result.success) {
      notify("error", result.error);
      return;
    }

    setAddresses((current) =>
      current.filter((address) => address.id !== addressId),
    );
    notify("success", "La dirección se quitó de tus direcciones activas.");
    router.refresh();
  };

  const openAddresses = () => {
    setActiveTab("resumen");
    setPaymentInfoOpen(false);
    window.setTimeout(
      () =>
        document
          .getElementById("address-section")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      0,
    );
  };

  const handleLogout = async () => {
    if (!window.confirm("¿Estás segura de que deseas cerrar sesión?")) return;
    setIsLoggingOut(true);
    await logoutUser("/login_usuario");
  };

  const changeAddressField = (field: keyof AddressFormValues, value: string) => {
    setAddressForm((current) => ({ ...current, [field]: value }));
  };

  return (
    <main className={styles.page}>
      <div className={styles.profileLayout}>
        <aside className={styles.sidebar}>
          <section className={styles.profileCard}>
            <div className={styles.profileBanner} aria-hidden="true" />
            <div className={styles.avatarWrap}>
              <div className={styles.avatar} aria-label={`Iniciales: ${getInitials(initialData.user.name)}`}>
                {getInitials(initialData.user.name)}
              </div>
              <button
                className={styles.cameraButton}
                type="button"
                aria-label="Cambiar foto de perfil, próximamente"
                onClick={() =>
                  notify("info", "La foto de perfil estará disponible próximamente.")
                }
              >
                <Camera size={18} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.profileIdentity}>
              <h1>{initialData.user.name}</h1>
              <p>{initialData.user.email}</p>
            </div>
          </section>

          <section className={styles.quickAccess} aria-label="Accesos rápidos">
            <button
              type="button"
              className={styles.quickAction}
              onClick={() =>
                notify("info", "El historial de navegación estará disponible próximamente.")
              }
            >
              <History aria-hidden="true" />
              <span>Historial de navegación</span>
            </button>
            <button
              type="button"
              className={styles.quickAction}
              onClick={openAddresses}
            >
              <MapPin aria-hidden="true" />
              <span>Dirección de envío</span>
            </button>
            <button
              type="button"
              className={styles.quickAction}
              aria-expanded={paymentInfoOpen}
              onClick={() => setPaymentInfoOpen((current) => !current)}
            >
              <CreditCard aria-hidden="true" />
              <span>Tarjetas y cuentas</span>
            </button>
            <button
              type="button"
              className={styles.quickAction}
              onClick={() =>
                notify("info", "La información de facturación estará disponible próximamente.")
              }
            >
              <Receipt aria-hidden="true" />
              <span>Facturación</span>
            </button>
          </section>
        </aside>

        <section className={styles.content}>
          <nav className={styles.tabs} aria-label="Secciones del perfil">
            <button
              type="button"
              className={activeTab === "resumen" ? styles.activeTab : ""}
              aria-current={activeTab === "resumen" ? "page" : undefined}
              onClick={() => {
                setActiveTab("resumen");
                setFeedback(null);
              }}
            >
              Resumen
            </button>
            <button
              type="button"
              className={activeTab === "configuracion" ? styles.activeTab : ""}
              aria-current={
                activeTab === "configuracion" ? "page" : undefined
              }
              onClick={() => {
                setActiveTab("configuracion");
                setFeedback(null);
              }}
            >
              Configuración
            </button>
          </nav>

          {feedback && (
            <p
              className={`${styles.feedback} ${styles[`feedback${feedback.kind}`]}`}
              role="status"
            >
              {feedback.message}
            </p>
          )}

          {paymentInfoOpen && activeTab === "resumen" && (
            <div className={styles.paymentInfo} role="status">
              Tus pagos se procesan con una pasarela segura. Dixema no guarda
              números de tarjeta.
            </div>
          )}

          {activeTab === "resumen" ? (
            <div className={styles.panelStack}>
              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Seguir mis pedidos</h2>
                  {initialData.orders.length > 0 && (
                    <Link className={styles.viewAll} href="/mis_pedidos">
                      Ver todos <ChevronRight size={17} aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {initialData.orders.length > 0 ? (
                  <div className={styles.ordersList}>
                    {initialData.orders.map((order) => {
                      const status = orderStatuses[order.status];
                      const href =
                        order.status === "CANCELLED"
                          ? `/pedido/${order.id}`
                          : `/pedido/${order.id}/rastreo`;

                      return (
                        <Link
                          className={styles.orderRow}
                          href={href}
                          key={order.id}
                        >
                          <span
                            className={`${styles.orderDot} ${styles[status.className]}`}
                            aria-hidden="true"
                          />
                          <span className={styles.orderNumber}>
                            {order.orderNumber}
                          </span>
                          <span className={styles.orderDate}>{order.date}</span>
                          <strong className={styles.orderTotal}>
                            {order.total}
                          </strong>
                          <span
                            className={`${styles.statusBadge} ${styles[status.className]}`}
                          >
                            {status.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className={styles.emptyState}>
                    <p>Aún no tienes pedidos</p>
                    <Link className={styles.outlineButton} href="/categorias">
                      Explorar catálogo
                    </Link>
                  </div>
                )}
              </section>

              {initialData.recommendedProducts.length > 0 && (
                <section className={styles.card}>
                  <div className={styles.cardHeading}>
                    <h2>Recomendados</h2>
                  </div>
                  <div className={styles.recommendedList}>
                    {initialData.recommendedProducts.map((product) => (
                      <article
                        className={styles.recommendedProduct}
                        key={product.id}
                      >
                        <div className={styles.productImage}>
                          {product.image ? (
                            <img src={product.image} alt="" />
                          ) : (
                            <Package aria-hidden="true" />
                          )}
                        </div>
                        <div className={styles.productDetails}>
                          <h3>{product.title}</h3>
                          <p>{product.companyName}</p>
                          <strong>{product.price}</strong>
                        </div>
                        <Link
                          className={styles.catalogButton}
                          href="/categorias"
                        >
                          Ver en catálogo
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              <section
                className={styles.card}
                id="address-section"
                aria-labelledby="address-section-heading"
              >
                <div className={styles.cardHeading}>
                  <h2 id="address-section-heading">Dirección de envío</h2>
                  <button
                    className={styles.addButton}
                    type="button"
                    onClick={() => beginAddressForm()}
                  >
                    <Plus size={17} aria-hidden="true" />
                    Agregar dirección
                  </button>
                </div>

                {addresses.length > 0 ? (
                  <div className={styles.addressList}>
                    {addresses.map((address) => (
                      <article className={styles.addressCard} key={address.id}>
                        <div className={styles.addressCopy}>
                          <strong>
                            {address.street} {address.numExt}
                            {address.numInt ? `, Int. ${address.numInt}` : ""}
                          </strong>
                          <span>{address.neighborhood}</span>
                          <span>
                            {address.city}, {address.state}, C.P.{" "}
                            {address.zipCode}
                          </span>
                        </div>
                        <div className={styles.addressActions}>
                          <button
                            type="button"
                            onClick={() => beginAddressForm(address)}
                            aria-label="Crear una dirección nueva a partir de esta"
                          >
                            <Pencil size={17} aria-hidden="true" />
                            Editar
                          </button>
                          <button
                            className={styles.deleteButton}
                            type="button"
                            onClick={() => handleDeleteAddress(address.id)}
                            aria-label="Eliminar dirección"
                          >
                            <Trash2 size={17} aria-hidden="true" />
                            Eliminar
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyAddress}>
                    <p>Aún no tienes direcciones guardadas.</p>
                  </div>
                )}

                {addressFormOpen && (
                  <form
                    className={styles.addressForm}
                    id="buyer-address-form"
                    onSubmit={handleAddressSubmit}
                  >
                    <h3>
                      {editingAddressId
                        ? "Crear nueva dirección"
                        : "Agregar dirección"}
                    </h3>
                    <p className={styles.formHint}>
                      {editingAddressId
                        ? "La dirección anterior se conservará en los pedidos y quedará inactiva."
                        : "Completa los datos de la dirección de envío."}
                    </p>
                    <div className={styles.formGrid}>
                      <label>
                        Calle
                        <input
                          required
                          maxLength={120}
                          value={addressForm.street}
                          onChange={(event) =>
                            changeAddressField("street", event.target.value)
                          }
                        />
                      </label>
                      <label>
                        Número exterior
                        <input
                          required
                          maxLength={30}
                          value={addressForm.numExt}
                          onChange={(event) =>
                            changeAddressField("numExt", event.target.value)
                          }
                        />
                      </label>
                      <label>
                        Número interior (opcional)
                        <input
                          maxLength={30}
                          value={addressForm.numInt}
                          onChange={(event) =>
                            changeAddressField("numInt", event.target.value)
                          }
                        />
                      </label>
                      <label>
                        Colonia
                        <input
                          required
                          maxLength={100}
                          value={addressForm.neighborhood}
                          onChange={(event) =>
                            changeAddressField(
                              "neighborhood",
                              event.target.value,
                            )
                          }
                        />
                      </label>
                      <label>
                        Ciudad
                        <input
                          required
                          maxLength={100}
                          value={addressForm.city}
                          onChange={(event) =>
                            changeAddressField("city", event.target.value)
                          }
                        />
                      </label>
                      <label>
                        Estado
                        <input
                          required
                          maxLength={100}
                          value={addressForm.state}
                          onChange={(event) =>
                            changeAddressField("state", event.target.value)
                          }
                        />
                      </label>
                      <label>
                        Código postal
                        <input
                          required
                          inputMode="numeric"
                          pattern="[0-9]{5}"
                          maxLength={5}
                          value={addressForm.zipCode}
                          onChange={(event) =>
                            changeAddressField("zipCode", event.target.value)
                          }
                        />
                      </label>
                    </div>
                    <div className={styles.formActions}>
                      <button
                        className={styles.outlineButton}
                        type="button"
                        disabled={isSavingAddress}
                        onClick={() => {
                          setAddressFormOpen(false);
                          setEditingAddressId(null);
                          setAddressForm(emptyAddress);
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        className={styles.primaryButton}
                        type="submit"
                        disabled={isSavingAddress}
                      >
                        {isSavingAddress
                          ? "Guardando..."
                          : editingAddressId
                            ? "Guardar nueva dirección"
                            : "Guardar dirección"}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          ) : (
            <div className={styles.panelStack}>
              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Cuenta</h2>
                </div>
                <form
                  className={styles.profileForm}
                  onSubmit={handleProfileSubmit}
                >
                  <h3>Información general</h3>
                  <label>
                    Nombre
                    <input
                      required
                      maxLength={80}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                  </label>
                  <label>
                    Teléfono
                    <input
                      inputMode="numeric"
                      maxLength={10}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="10 dígitos"
                    />
                  </label>
                  <label>
                    Correo electrónico
                    <input value={initialData.user.email} readOnly />
                  </label>
                  <button
                    className={styles.primaryButton}
                    type="submit"
                    disabled={isSavingProfile}
                  >
                    {isSavingProfile ? "Guardando..." : "Guardar cambios"}
                  </button>
                </form>
                <div className={styles.passwordRow}>
                  <div className={styles.settingIcon}>
                    <KeyRound aria-hidden="true" />
                  </div>
                  <div className={styles.settingText}>
                    <strong>Cambiar contraseña</strong>
                    <span>Solicita un enlace de recuperación para tu correo.</span>
                  </div>
                  <Link
                    href={`/olvide_contrasena?email=${encodeURIComponent(initialData.user.email)}&role=usuario`}
                    aria-label="Cambiar contraseña"
                  >
                    <ChevronRight aria-hidden="true" />
                  </Link>
                </div>
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Configuración</h2>
                </div>
                <div className={styles.settingsList}>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() =>
                      notify("info", "Política de privacidad: próximamente.")
                    }
                  >
                    <span className={styles.settingIcon}>
                      <Shield aria-hidden="true" />
                    </span>
                    <span className={styles.settingText}>
                      <strong>Política de privacidad</strong>
                      <small>Próximamente</small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() =>
                      notify("info", "Derechos ARCO: próximamente.")
                    }
                  >
                    <span className={styles.settingIcon}>
                      <ShieldCheck aria-hidden="true" />
                    </span>
                    <span className={styles.settingText}>
                      <strong>Derechos ARCO</strong>
                      <small>Próximamente</small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() =>
                      notify("info", "Términos y condiciones: próximamente.")
                    }
                  >
                    <span className={styles.settingIcon}>
                      <Scale aria-hidden="true" />
                    </span>
                    <span className={styles.settingText}>
                      <strong>Términos y condiciones</strong>
                      <small>Próximamente</small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <div className={styles.settingRow}>
                    <span className={styles.settingIcon}>
                      <Globe aria-hidden="true" />
                    </span>
                    <span className={styles.settingText}>
                      <strong>Idioma</strong>
                      <small>Español · Próximamente</small>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </div>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new Event("dixema:open-chat"))
                    }
                  >
                    <span className={styles.settingIcon}>
                      <Headphones aria-hidden="true" />
                    </span>
                    <span className={styles.settingText}>
                      <strong>Ayuda &amp; Soporte</strong>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    className={`${styles.settingRow} ${styles.logoutRow}`}
                    type="button"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                  >
                    <span className={styles.settingIcon}>
                      <LogOut aria-hidden="true" />
                    </span>
                    <span className={styles.settingText}>
                      <strong>
                        {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                      </strong>
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                </div>
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Notificaciones</h2>
                </div>
                <Link className={styles.notificationLink} href="/notificaciones">
                  <Bell aria-hidden="true" />
                  <span>Ver mis notificaciones</span>
                  <ChevronRight aria-hidden="true" />
                </Link>
              </section>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
