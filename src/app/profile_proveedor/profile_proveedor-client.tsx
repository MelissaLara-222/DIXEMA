"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Camera,
  ChevronRight,
  Globe,
  Headphones,
  KeyRound,
  LogOut,
  Package,
  Pencil,
  Plus,
  Scale,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { logoutUser } from "@/actions/auth";
import { actualizarEmpresa } from "@/actions/profile-proveedor";
import styles from "./profile_proveedor.module.css";

type CompanyStatus = "PAYMENT_CONFIRMED" | "PROCESSING";
type Feedback = { kind: "success" | "error" | "info"; message: string };

type CompanyFormValues = {
  legalName: string;
  rfc: string;
  description: string;
  website: string;
  phone: string;
  logoUrl: string;
};

export type ProfileProveedorData = {
  user: { name: string; email: string; phone: string };
  company: {
    legalName: string;
    rfc: string;
    description: string;
    website: string;
    logoUrl: string;
    isVerified: boolean;
  } | null;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: CompanyStatus;
    date: string;
    total: string;
  }>;
  products: Array<{
    id: string;
    title: string;
    image: string | null;
    price: string;
    stock: number;
  }>;
};

const orderStatuses: Record<
  CompanyStatus,
  { label: string; className: string }
> = {
  PAYMENT_CONFIRMED: { label: "Confirmado", className: "statusBlue" },
  PROCESSING: { label: "En preparación", className: "statusBlue" },
};

function getInitials(value: string) {
  return (
    value
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toLocaleUpperCase("es-MX") || "?"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export default function ProfileProveedorClient({
  initialData,
}: {
  initialData: ProfileProveedorData;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"resumen" | "configuracion">(
    "resumen",
  );
  const [form, setForm] = useState<CompanyFormValues>({
    legalName: initialData.company?.legalName ?? "",
    rfc: initialData.company?.rfc ?? "",
    description: initialData.company?.description ?? "",
    website: initialData.company?.website ?? "",
    phone: initialData.user.phone,
    logoUrl: initialData.company?.logoUrl ?? "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    setForm({
      legalName: initialData.company?.legalName ?? "",
      rfc: initialData.company?.rfc ?? "",
      description: initialData.company?.description ?? "",
      website: initialData.company?.website ?? "",
      phone: initialData.user.phone,
      logoUrl: initialData.company?.logoUrl ?? "",
    });
  }, [initialData.company, initialData.user.phone]);

  const notify = (kind: Feedback["kind"], message: string) => {
    setFeedback({ kind, message });
  };

  const updateField = (field: keyof CompanyFormValues, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setFeedback(null);

    try {
      const result = await actualizarEmpresa(form);
      if (!result.success) {
        notify("error", result.error);
        return;
      }

      notify(
        "success",
        "Los datos de tu empresa se guardaron correctamente.",
      );
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      notify("error", "Selecciona una imagen JPG, PNG o WEBP.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify("error", "La imagen no puede superar los 5 MB.");
      event.target.value = "";
      return;
    }

    setIsUploadingLogo(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/upload-image", {
        method: "POST",
        body: formData,
      });
      const payload: unknown = await response.json();
      if (!isRecord(payload)) {
        notify("error", "No se pudo leer la respuesta de carga del logo.");
        return;
      }
      if (!response.ok) {
        notify(
          "error",
          typeof payload.error === "string"
            ? payload.error
            : "No se pudo subir el logo.",
        );
        return;
      }
      if (typeof payload.url !== "string") {
        notify("error", "El servicio no devolvió una URL de imagen válida.");
        return;
      }

      const uploadedUrl = new URL(payload.url);
      if (
        uploadedUrl.protocol !== "https:" ||
        uploadedUrl.hostname !== "res.cloudinary.com"
      ) {
        notify("error", "El logo debe alojarse en Cloudinary.");
        return;
      }

      updateField("logoUrl", uploadedUrl.toString());
      notify("success", "Logo cargado. Guarda los cambios para aplicarlo.");
    } catch {
      notify("error", "No se pudo subir el logo. Inténtalo de nuevo.");
    } finally {
      setIsUploadingLogo(false);
      event.target.value = "";
    }
  };

  const handleLogout = async () => {
    if (!window.confirm("¿Deseas cerrar sesión?")) return;
    setIsLoggingOut(true);
    await logoutUser("/login_proveedor");
  };

  const companyName =
    initialData.company?.legalName || "Completa los datos de tu empresa";
  const avatarName = initialData.company?.legalName || initialData.user.name;

  return (
    <main className={styles.page}>
      <div className={styles.profileLayout}>
        <aside className={styles.sidebar}>
          <section className={styles.profileCard}>
            <div className={styles.profileBanner} aria-hidden="true" />
            <div className={styles.avatar}>
              {form.logoUrl ? (
                <img
                  src={form.logoUrl}
                  alt={`Logo de ${initialData.company?.legalName || "la empresa"}`}
                />
              ) : (
                <span>{getInitials(avatarName)}</span>
              )}
              {initialData.company?.isVerified && (
                <span className={styles.verifiedBadge}>Empresa verificada</span>
              )}
            </div>
            <h1>{companyName}</h1>
            <p className={styles.userIdentity}>
              {initialData.user.name} · {initialData.user.email}
            </p>
            <button
              className={styles.cameraButton}
              type="button"
              onClick={() => {
                setActiveTab("configuracion");
                notify("info", "Sube el logo de tu empresa desde Datos de la empresa.");
              }}
            >
              <Camera size={17} aria-hidden="true" />
              Editar logo
            </button>
          </section>

          <nav className={styles.quickAccess} aria-label="Accesos rápidos">
            <Link className={styles.quickAction} href="/gestion_producto">
              <Package aria-hidden="true" />
              <span>Mis productos</span>
            </Link>
            <Link className={styles.quickAction} href="/dashboard">
              <ChevronRight aria-hidden="true" />
              <span>Pedidos</span>
            </Link>
            <Link
              className={styles.quickAction}
              href="/notificacionesprovedor"
            >
              <Bell aria-hidden="true" />
              <span>Notificaciones</span>
            </Link>
            <Link className={styles.quickAction} href="/nuevo_producto">
              <Plus aria-hidden="true" />
              <span>Nuevo producto</span>
            </Link>
          </nav>
        </aside>

        <section className={styles.content}>
          <nav className={styles.tabs} aria-label="Secciones del perfil">
            <button
              className={activeTab === "resumen" ? styles.activeTab : ""}
              type="button"
              aria-current={activeTab === "resumen" ? "page" : undefined}
              onClick={() => {
                setActiveTab("resumen");
                setFeedback(null);
              }}
            >
              Resumen
            </button>
            <button
              className={
                activeTab === "configuracion" ? styles.activeTab : ""
              }
              type="button"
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

          {activeTab === "resumen" ? (
            <div className={styles.panelStack}>
              {!initialData.company && (
                <div className={styles.setupNotice}>
                  <strong>Completa los datos de tu empresa</strong>
                  <span>
                    Registra la razón social y los datos de contacto de tu
                    proveedor.
                  </span>
                  <button
                    className={styles.outlineButton}
                    type="button"
                    onClick={() => setActiveTab("configuracion")}
                  >
                    Completar datos
                  </button>
                </div>
              )}

              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Pedidos por atender</h2>
                  <Link className={styles.viewAll} href="/dashboard">
                    Ver todos <ChevronRight size={17} aria-hidden="true" />
                  </Link>
                </div>
                {initialData.orders.length > 0 ? (
                  <div className={styles.ordersList}>
                    {initialData.orders.map((order) => {
                      const status = orderStatuses[order.status];
                      return (
                        <Link
                          className={styles.orderRow}
                          href="/dashboard"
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
                  <p className={styles.emptyState}>
                    No tienes pedidos pendientes
                  </p>
                )}
              </section>

              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Mis productos recientes</h2>
                  <Link
                    className={styles.viewAll}
                    href="/gestion_producto"
                  >
                    Ver productos <ChevronRight size={17} aria-hidden="true" />
                  </Link>
                </div>
                {initialData.products.length > 0 ? (
                  <div className={styles.productList}>
                    {initialData.products.map((product) => (
                      <article className={styles.productRow} key={product.id}>
                        <div className={styles.productImage}>
                          {product.image ? (
                            <img src={product.image} alt="" />
                          ) : (
                            <Package aria-hidden="true" />
                          )}
                        </div>
                        <div className={styles.productInfo}>
                          <h3>{product.title}</h3>
                          <strong>{product.price}</strong>
                          <span>Stock: {product.stock}</span>
                        </div>
                        {product.stock < 5 && (
                          <span className={styles.lowStock}>Stock bajo</span>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyProducts}>
                    <p>Aún no tienes productos activos.</p>
                    <Link
                      className={styles.outlineButton}
                      href="/nuevo_producto"
                    >
                      Publicar producto
                    </Link>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className={styles.panelStack}>
              <section className={styles.card}>
                <div className={styles.cardHeading}>
                  <h2>Datos de la empresa</h2>
                </div>
                {!initialData.company && (
                  <p className={styles.formNotice}>
                    Completa los datos de tu empresa para crearla y vincularla
                    con tu cuenta de proveedor.
                  </p>
                )}

                <form className={styles.companyForm} onSubmit={handleSubmit}>
                  <label>
                    Razón social
                    <input
                      required
                      maxLength={120}
                      value={form.legalName}
                      onChange={(event) =>
                        updateField("legalName", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    RFC
                    <input
                      maxLength={13}
                      value={form.rfc}
                      onChange={(event) =>
                        updateField(
                          "rfc",
                          event.target.value.toLocaleUpperCase("es-MX"),
                        )
                      }
                      placeholder="Opcional"
                    />
                  </label>
                  <label>
                    Descripción
                    <textarea
                      maxLength={500}
                      rows={4}
                      value={form.description}
                      onChange={(event) =>
                        updateField("description", event.target.value)
                      }
                    />
                    <small>{form.description.length}/500</small>
                  </label>
                  <label>
                    Sitio web
                    <input
                      type="url"
                      value={form.website}
                      onChange={(event) =>
                        updateField("website", event.target.value)
                      }
                      placeholder="https://ejemplo.com"
                    />
                  </label>
                  <label>
                    Teléfono de contacto
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(event) =>
                        updateField("phone", event.target.value)
                      }
                      placeholder="Opcional"
                    />
                  </label>

                  <div className={styles.logoField}>
                    <span>Logo de la empresa</span>
                    <div className={styles.logoUpload}>
                      {form.logoUrl ? (
                        <img
                          className={styles.logoPreview}
                          src={form.logoUrl}
                          alt="Vista previa del logo"
                        />
                      ) : (
                        <div className={styles.logoPlaceholder}>
                          <Camera aria-hidden="true" />
                          <span>Sin logo</span>
                        </div>
                      )}
                      <div className={styles.logoUploadAction}>
                        <label className={styles.outlineButton}>
                          {isUploadingLogo ? "Subiendo..." : "Subir imagen"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={isUploadingLogo}
                            onChange={handleLogoChange}
                          />
                        </label>
                        <small>JPG, PNG o WEBP · Máximo 5 MB</small>
                      </div>
                    </div>
                  </div>

                  <button
                    className={styles.primaryButton}
                    type="submit"
                    disabled={isSaving || isUploadingLogo}
                  >
                    {isSaving
                      ? "Guardando..."
                      : initialData.company
                        ? "Guardar cambios"
                        : "Crear y vincular empresa"}
                  </button>
                </form>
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
                    <Shield aria-hidden="true" />
                    <span>Política de privacidad</span>
                    <small>Próximamente</small>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() => notify("info", "Derechos ARCO: próximamente.")}
                  >
                    <ShieldCheck aria-hidden="true" />
                    <span>Derechos ARCO</span>
                    <small>Próximamente</small>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() =>
                      notify("info", "Términos y condiciones: próximamente.")
                    }
                  >
                    <Scale aria-hidden="true" />
                    <span>Términos y condiciones</span>
                    <small>Próximamente</small>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <div className={styles.settingRow}>
                    <Globe aria-hidden="true" />
                    <span>Idioma</span>
                    <small>Español · Próximamente</small>
                    <ChevronRight aria-hidden="true" />
                  </div>
                  <Link
                    className={styles.settingRow}
                    href="/olvide_contrasena?role=proveedor"
                  >
                    <KeyRound aria-hidden="true" />
                    <span>Cambiar contraseña</span>
                    <ChevronRight aria-hidden="true" />
                  </Link>
                  <button
                    className={styles.settingRow}
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new Event("dixema:open-chat"))
                    }
                  >
                    <Headphones aria-hidden="true" />
                    <span>Ayuda &amp; Soporte</span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                  <button
                    className={`${styles.settingRow} ${styles.logoutRow}`}
                    type="button"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                  >
                    <LogOut aria-hidden="true" />
                    <span>
                      {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
                    </span>
                    <ChevronRight aria-hidden="true" />
                  </button>
                </div>
              </section>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
