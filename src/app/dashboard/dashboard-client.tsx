/* eslint-disable @next/next/no-img-element */
"use client";

import { Fragment, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { advanceSupplierOrder } from "@/actions/ventas-mayoreo";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Boxes,
  LogOut,
  TrendingUp,
  Users,
  AlertTriangle,
  Menu,
  X,
} from "lucide-react";
import "./dashboard.css";

export type DashboardProduct = {
  id: string;
  title: string;
  price: string;
  stock: number;
  image: string;
  category: { name: string };
};

export type DashboardRecentActivity = {
  id: string;
  orderNumber: string;
  buyerName: string;
  elapsed: string;
  items: string[];
};

export type DashboardSalesOrder = {
  id: string;
  orderNumber: string;
  buyerName: string;
  date: string;
  total: string;
  status: string;
  carrier: string | null;
  trackingNumber: string | null;
  shippingAddress: string[];
  items: {
    id: string;
    title: string;
    image: string | null;
    quantity: number;
    total: string;
  }[];
};

type Props = {
  products: DashboardProduct[];
  salesOrders: DashboardSalesOrder[];
  companyName: string;
  hasCompany: boolean;
  monthlySales: string;
  newOrderCount: number;
  customerCount: number;
  criticalStockCount: number;
  recentActivity: DashboardRecentActivity[];
};

// Definimos los tipos de pestañas permitidas
type TabType = "panel" | "productos" | "ventas" | "inventario";

export default function DashboardClient({
  products,
  salesOrders,
  companyName,
  hasCompany,
  monthlySales,
  newOrderCount,
  customerCount,
  criticalStockCount,
  recentActivity,
}: Props) {
  const [tab, setTab] = useState<TabType>("panel");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let refreshInterval: number | null = null;

    const stopRefreshInterval = () => {
      if (refreshInterval !== null) {
        window.clearInterval(refreshInterval);
        refreshInterval = null;
      }
    };

    const startRefreshInterval = () => {
      if (
        document.visibilityState === "visible" &&
        refreshInterval === null
      ) {
        refreshInterval = window.setInterval(() => {
          if (document.visibilityState === "visible") {
            router.refresh();
          }
        }, 60_000);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        startRefreshInterval();
      } else {
        stopRefreshInterval();
      }
    };

    const handleWindowFocus = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    };

    startRefreshInterval();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      stopRefreshInterval();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [router]);

  // Cerrar menú al cambiar de pestaña en móvil
  const handleTabChange = (newTab: TabType) => {
    setTab(newTab);
    setIsMenuOpen(false);
  };

  const menu = [
    {
      id: "panel" as TabType,
      label: "Panel Principal",
      icon: <LayoutDashboard size={20} />,
    },
    {
      id: "productos" as TabType,
      label: "Mis Productos",
      icon: <Package size={20} />,
    },
    {
      id: "ventas" as TabType,
      label: "Ventas Mayoreo",
      icon: <ShoppingCart size={20} />,
    },
    {
      id: "inventario" as TabType,
      label: "Inventario",
      icon: <Boxes size={20} />,
    },
  ];

  return (
    <div className="layout page-dashboard-proveedor">
      {/* Overlay para móviles */}
      {isMenuOpen && (
        <div
          className="menu-overlay"
          onClick={() => setIsMenuOpen(false)}
        ></div>
      )}

      {/* Sidebar Responsivo */}
      <aside className={`sidebar ${isMenuOpen ? "open" : ""}`}>
        <div className="sidebarHeader">
          <div className="logo-box">
            <h2>Dixema</h2>
            <span>Proveedor Oficial</span>
          </div>
          {/* Botón cerrar móvil */}
          <button
            className="close-menu-btn"
            onClick={() => setIsMenuOpen(false)}
          >
            <X size={24} />
          </button>
        </div>

        <nav className="menu">
          {menu.map((item) => (
            <button
              key={item.id}
              className={tab === item.id ? "active" : ""}
              onClick={() => handleTabChange(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebarFooter">
          <button
            className="logout"
            onClick={() => router.push("/gestion_producto")}
          >
            <LogOut size={18} />
            <span>Gestión Producto</span>
          </button>
        </div>
      </aside>

      <main className="content">
        {/* Mobile Header con Hamburguesa */}
        <header className="mobile-header">
          <button className="hamburger-btn" onClick={() => setIsMenuOpen(true)}>
            <Menu size={28} />
          </button>
          <h2 className="mobile-logo">Dixema</h2>
        </header>

        <div className="view-wrapper">
          {!hasCompany && tab !== "ventas" && (
            <div className="card dashboard-no-company" role="status">
              Aún no has publicado productos
            </div>
          )}
          {tab === "panel" && (
            <Panel
              companyName={companyName}
              monthlySales={monthlySales}
              newOrderCount={newOrderCount}
              customerCount={customerCount}
              criticalStockCount={criticalStockCount}
              recentActivity={recentActivity}
            />
          )}
          {tab === "productos" && (
            <Productos products={products} hasCompany={hasCompany} />
          )}
          {tab === "ventas" && <Ventas orders={salesOrders} />}
          {tab === "inventario" && <Inventario products={products} />}
        </div>
      </main>
    </div>
  );
}

/* --- VISTAS INTERNAS --- */

function Panel({
  companyName,
  monthlySales,
  newOrderCount,
  customerCount,
  criticalStockCount,
  recentActivity,
}: {
  companyName: string;
  monthlySales: string;
  newOrderCount: number;
  customerCount: number;
  criticalStockCount: number;
  recentActivity: DashboardRecentActivity[];
}) {
  return (
    <div className="fade-in">
      <div className="header-main">
        <h1>
          Resumen de <span>Negocio</span>
        </h1>
        <p>
          Bienvenido, <strong>{companyName}</strong>
        </p>
      </div>

      <div className="stats-grid">
        <Stat
          title="Ventas Mes"
          value={monthlySales}
          icon={<TrendingUp color="#f3961c" />}
        />
        <Stat
          title="Pedidos Nuevos"
          value={String(newOrderCount)}
          icon={<ShoppingCart color="#f3961c" />}
        />
        <Stat
          title="Clientes"
          value={String(customerCount)}
          icon={<Users color="#f3961c" />}
        />
        <Stat
          title="Stock Crítico"
          value={String(criticalStockCount)}
          icon={<AlertTriangle color="#ef4444" />}
        />
      </div>

      <div className="lower-grid">
        <div className="card main-chart">
          <h3>Rendimiento de Ventas</h3>
          <div className="chart-placeholder">
            Gráfica de actividad próximamente 📊
          </div>
        </div>

        <div className="card activity-feed">
          <h3>Actividad Reciente</h3>
          {recentActivity.length === 0 ? (
            <p className="activity-empty">Sin actividad reciente</p>
          ) : (
            <ul className="activity-list">
              {recentActivity.map((activity) => (
                <li key={activity.id}>
                  <div className="activity-order-heading">
                    <strong>{activity.orderNumber}</strong>
                    <span className="time">{activity.elapsed}</span>
                  </div>
                  <span>{activity.buyerName}</span>
                  <span className="activity-order-items">
                    {activity.items.join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

interface StatProps {
  title: string;
  value: string;
  icon: React.ReactNode;
}

function Stat({ title, value, icon }: StatProps) {
  return (
    <div className="card stat-card">
      <div className="stat-content">
        <p>{title}</p>
        <strong>{value}</strong>
      </div>
      <div className="stat-icon">{icon}</div>
    </div>
  );
}

function Productos({
  products,
  hasCompany,
}: {
  products: DashboardProduct[];
  hasCompany: boolean;
}) {
  return (
    <div className="fade-in">
      <h1>
        Mis <span>Productos</span>
      </h1>
      {products.length === 0 ? (
        <div className="card product-empty">
          <p>Aún no tienes productos</p>
          {!hasCompany && (
            <p className="product-empty-note">
              Aún no has publicado productos
            </p>
          )}
          <Link className="product-create-button" href="/nuevo_producto">
            Agregar producto
          </Link>
        </div>
      ) : (
        <div className="products-grid">
          {products.map((product) => (
            <div key={product.id} className="card product-card">
              <img
                src={product.image}
                alt={product.title}
                className="product-img-render"
              />
              <div className="product-info">
                <h3>{product.title}</h3>
                <div className="price-row">
                  <strong>{product.price}</strong>
                  <span
                    className={`stock-label ${product.stock < 5 ? "low-stock" : ""}`}
                  >
                    Stock: {product.stock}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Ventas({ orders }: { orders: DashboardSalesOrder[] }) {
  const router = useRouter();
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [shippingFormOrderId, setShippingFormOrderId] = useState<string | null>(
    null,
  );
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [submittingOrderId, setSubmittingOrderId] = useState<string | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    orderId: string;
    message: string;
    isError: boolean;
  } | null>(null);

  const actionLabels: Record<string, string> = {
    PAYMENT_CONFIRMED: "Marcar en preparación",
    PROCESSING: "Marcar como enviado",
    SHIPPED: "Marcar como entregado",
  };
  const statusLabels: Record<string, string> = {
    PAYMENT_CONFIRMED: "Confirmado",
    PROCESSING: "En preparación",
    SHIPPED: "En camino",
    DELIVERED: "Entregado",
  };
  const statusClasses: Record<string, string> = {
    PAYMENT_CONFIRMED: "sales-status-confirmed",
    PROCESSING: "sales-status-processing",
    SHIPPED: "sales-status-shipped",
    DELIVERED: "sales-status-delivered",
  };

  const toggleOrderDetails = (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      if (shippingFormOrderId === orderId) {
        setShippingFormOrderId(null);
        setCarrier("");
        setTrackingNumber("");
      }
      return;
    }

    if (shippingFormOrderId) {
      setShippingFormOrderId(null);
      setCarrier("");
      setTrackingNumber("");
    }
    setExpandedOrderId(orderId);
  };

  const advanceOrder = async (
    order: DashboardSalesOrder,
    shippingCarrier = "",
    shippingTrackingNumber = "",
  ) => {
    setSubmittingOrderId(order.id);
    setFeedback(null);

    try {
      const result = await advanceSupplierOrder(
        order.id,
        order.status,
        shippingCarrier,
        shippingTrackingNumber,
      );

      if (!result.success) {
        setExpandedOrderId(order.id);
        setFeedback({
          orderId: order.id,
          message: result.error,
          isError: true,
        });
        return;
      }

      setShippingFormOrderId(null);
      setCarrier("");
      setTrackingNumber("");
      setExpandedOrderId(order.id);
      setFeedback({
        orderId: order.id,
        message: "Estado actualizado y comprador notificado.",
        isError: false,
      });
      router.refresh();
    } catch {
      setExpandedOrderId(order.id);
      setFeedback({
        orderId: order.id,
        message: "No se pudo actualizar el pedido. Inténtalo de nuevo.",
        isError: true,
      });
    } finally {
      setSubmittingOrderId(null);
    }
  };

  const handleAdvanceClick = (order: DashboardSalesOrder) => {
    if (order.status === "PROCESSING") {
      setExpandedOrderId(order.id);
      setShippingFormOrderId(order.id);
      setCarrier("");
      setTrackingNumber("");
      setFeedback(null);
      return;
    }

    void advanceOrder(order);
  };

  return (
    <div className="fade-in">
      <h1>
        Ventas <span>Mayoreo</span>
      </h1>
      {orders.length === 0 ? (
        <div className="card sales-empty">Aún no tienes pedidos</div>
      ) : (
      <div className="card table-card">
        <div className="table-responsive">
          <table className="sales-orders-table">
            <thead>
              <tr>
                <th>Número de pedido</th>
                <th>Comprador</th>
                <th>Fecha</th>
                <th>Total de tus artículos</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <Fragment key={order.id}>
                  <tr>
                    <td>{order.orderNumber}</td>
                    <td>{order.buyerName}</td>
                    <td>{order.date}</td>
                    <td>
                      <strong>{order.total}</strong>
                    </td>
                    <td>
                      <span
                        className={`sales-status ${
                          statusClasses[order.status] ?? "sales-status-pending"
                        }`}
                      >
                        {statusLabels[order.status] ?? order.status}
                      </span>
                    </td>
                    <td>
                      <div className="sales-row-actions">
                        <button
                          className="sales-details-button"
                          type="button"
                          aria-expanded={expandedOrderId === order.id}
                          onClick={() => toggleOrderDetails(order.id)}
                        >
                          {expandedOrderId === order.id
                            ? "Ocultar"
                            : "Ver pedido"}
                        </button>
                        {actionLabels[order.status] ? (
                          <button
                            className="sales-advance-button"
                            type="button"
                            disabled={submittingOrderId === order.id}
                            onClick={() => handleAdvanceClick(order)}
                          >
                            {actionLabels[order.status]}
                          </button>
                        ) : (
                          <span className="sales-delivered">
                            Pedido entregado
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expandedOrderId === order.id && (
                    <tr className="sales-details-row">
                      <td colSpan={6}>
                        <div className="sales-order-details">
                          <section>
                            <h3>Artículos de tu empresa</h3>
                            <ul className="sales-items">
                              {order.items.map((item) => (
                                <li key={item.id}>
                                  {item.image ? (
                                    <img src={item.image} alt="" />
                                  ) : (
                                    <span className="sales-image-placeholder">
                                      <Package size={20} />
                                    </span>
                                  )}
                                  <span className="sales-item-title">
                                    {item.title}
                                  </span>
                                  <strong>
                                    {item.quantity} uds. · {item.total}
                                  </strong>
                                </li>
                              ))}
                            </ul>
                          </section>
                          <section className="sales-shipping-info">
                            <h3>Dirección de envío</h3>
                            <address>
                              {order.shippingAddress.map((line) => (
                                <span key={line}>{line}</span>
                              ))}
                            </address>
                            <p>
                              Paquetería:{" "}
                              <strong>{order.carrier || "Sin asignar"}</strong>
                            </p>
                            <p>
                              Número de guía:{" "}
                              <strong>
                                {order.trackingNumber || "Sin asignar"}
                              </strong>
                            </p>
                          </section>
                          {shippingFormOrderId === order.id && (
                            <form
                              className="sales-shipping-form"
                              onSubmit={(event) => {
                                event.preventDefault();
                                void advanceOrder(
                                  order,
                                  carrier,
                                  trackingNumber,
                                );
                              }}
                            >
                              <h3>Datos del envío</h3>
                              <label>
                                Paquetería
                                <input
                                  value={carrier}
                                  maxLength={60}
                                  required
                                  onChange={(event) =>
                                    setCarrier(event.target.value)
                                  }
                                />
                              </label>
                              <label>
                                Número de guía
                                <input
                                  value={trackingNumber}
                                  maxLength={60}
                                  required
                                  onChange={(event) =>
                                    setTrackingNumber(event.target.value)
                                  }
                                />
                              </label>
                              <div className="sales-form-actions">
                                <button
                                  className="sales-advance-button"
                                  type="submit"
                                  disabled={submittingOrderId === order.id}
                                >
                                  {submittingOrderId === order.id
                                    ? "Guardando..."
                                    : "Confirmar envío"}
                                </button>
                                <button
                                  className="sales-details-button"
                                  type="button"
                                  onClick={() => {
                                    setShippingFormOrderId(null);
                                    setCarrier("");
                                    setTrackingNumber("");
                                  }}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </form>
                          )}
                          {feedback?.orderId === order.id && (
                            <p
                              className={
                                feedback.isError
                                  ? "sales-feedback sales-feedback-error"
                                  : "sales-feedback"
                              }
                              role={feedback.isError ? "alert" : "status"}
                            >
                              {feedback.message}
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}

function Inventario({ products }: { products: DashboardProduct[] }) {
  const productosCriticos = products.filter((product) => product.stock < 5);

  return (
    <div className="fade-in">
      <h1>
        Inventario <span>General</span>
      </h1>
      {productosCriticos.length === 0 ? (
        <div className="card alert-card">
          <div className="alert-text">
            <p>Todo el inventario está en orden</p>
          </div>
        </div>
      ) : (
        productosCriticos.map((product) => (
          <div className="card alert-card" key={product.id}>
            <AlertTriangle size={32} color="#f3961c" />
            <div className="alert-text">
              <h3>
                {product.title}: quedan {product.stock} unidades
              </h3>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
