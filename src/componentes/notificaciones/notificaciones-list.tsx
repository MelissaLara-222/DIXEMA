"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Mail,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import {
  eliminarNotificacion,
  marcarLeida,
  marcarTodasLeidas,
} from "@/actions/notificaciones";
import {
  getNotificationCategory,
  getSafeNotificationPath,
  type NotificationCategory,
  type NotificationRole,
} from "@/lib/notification-links";
import styles from "./notificaciones-list.module.css";

export type NotificationView = {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

type Filter = "all" | "orders" | "messages";
type Feedback = { kind: "error"; message: string };

type NotificacionesListProps = {
  initialNotifications: NotificationView[];
  role: NotificationRole;
  backHref: string;
  description: string;
  emptyDescription: string;
};

function getDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((item) => item.type === type)?.value ?? 0);

  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
  };
}

function getDateLabel(value: string) {
  const date = new Date(value);
  const notificationDate = getDateParts(date);
  const today = getDateParts(new Date());
  const notificationKey = Date.UTC(
    notificationDate.year,
    notificationDate.month - 1,
    notificationDate.day,
  );
  const todayKey = Date.UTC(today.year, today.month - 1, today.day);

  if (notificationKey === todayKey) return "Hoy";
  if (notificationKey === todayKey - 24 * 60 * 60 * 1000) return "Ayer";

  const day = String(notificationDate.day).padStart(2, "0");
  const month = String(notificationDate.month).padStart(2, "0");
  const year = String(notificationDate.year).slice(-2);
  return `${day}-${month}-${year}`;
}

function getCategoryIcon(
  category: NotificationCategory,
  role: NotificationRole,
) {
  if (category === "orders") return role === "SELLER" ? ShoppingBag : Truck;
  if (category === "messages") return Mail;
  return Bell;
}

export default function NotificacionesList({
  initialNotifications,
  role,
  backHref,
  description,
  emptyDescription,
}: NotificacionesListProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [filter, setFilter] = useState<Filter>("all");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  useEffect(() => {
    let intervalId: number | null = null;

    const clearRefreshInterval = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const startRefreshInterval = () => {
      clearRefreshInterval();
      if (document.visibilityState === "visible") {
        intervalId = window.setInterval(() => router.refresh(), 60_000);
      }
    };

    const handleVisibilityChange = () => {
      startRefreshInterval();
    };

    const handleFocus = () => {
      if (document.visibilityState === "visible") router.refresh();
    };

    startRefreshInterval();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearRefreshInterval();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [router]);

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((notification) => {
        if (filter === "all") return true;
        return getNotificationCategory(notification.link, role) === filter;
      }),
    [filter, notifications, role],
  );
  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;

  const handleMarkRead = async (notification: NotificationView) => {
    if (busyAction) return;
    const previousNotifications = notifications;
    const clientPath = getSafeNotificationPath(notification.link, role);

    setBusyAction(notification.id);
    setFeedback(null);
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id ? { ...item, isRead: true } : item,
      ),
    );

    try {
      const result = await marcarLeida(notification.id, role);
      if (!result.success) {
        setNotifications(previousNotifications);
        setFeedback({ kind: "error", message: result.error });
        return;
      }

      const serverPath = getSafeNotificationPath(result.link ?? null, role);
      if (clientPath && serverPath && clientPath === serverPath) {
        router.push(serverPath);
      } else {
        router.refresh();
      }
    } catch {
      setNotifications(previousNotifications);
      setFeedback({
        kind: "error",
        message: "No se pudo actualizar la notificación. Inténtalo de nuevo.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (busyAction || unreadCount === 0) return;
    const previousNotifications = notifications;

    setBusyAction("all");
    setFeedback(null);
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, isRead: true })),
    );

    try {
      const result = await marcarTodasLeidas(role);
      if (!result.success) {
        setNotifications(previousNotifications);
        setFeedback({ kind: "error", message: result.error });
        return;
      }
      router.refresh();
    } catch {
      setNotifications(previousNotifications);
      setFeedback({
        kind: "error",
        message: "No se pudieron marcar como leídas. Inténtalo de nuevo.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelete = async (notificationId: string) => {
    if (busyAction) return;
    const previousNotifications = notifications;

    setBusyAction(notificationId);
    setFeedback(null);
    setNotifications((current) =>
      current.filter((notification) => notification.id !== notificationId),
    );

    try {
      const result = await eliminarNotificacion(notificationId, role);
      if (!result.success) {
        setNotifications(previousNotifications);
        setFeedback({ kind: "error", message: result.error });
        return;
      }
      router.refresh();
    } catch {
      setNotifications(previousNotifications);
      setFeedback({
        kind: "error",
        message: "No se pudo eliminar la notificación. Inténtalo de nuevo.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const showEmptyList = notifications.length === 0;
  const showEmptyCategory =
    notifications.length > 0 && filteredNotifications.length === 0;

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <Link className={styles.backLink} href={backHref}>
            <ArrowLeft size={22} aria-hidden="true" />
            <span className={styles.visuallyHidden}>Regresar</span>
          </Link>
          <div className={styles.heading}>
            <h1>Notificaciones</h1>
            <span className={styles.headingUnderline} aria-hidden="true" />
          </div>
        </header>

        <section className={styles.intro}>
          <div className={styles.introTop}>
            <h2>¿Qué está pasando?</h2>
            <button
              className={styles.markAllButton}
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0 || busyAction !== null}
            >
              Marcar todas como leídas
            </button>
          </div>
          <p>{description}</p>
        </section>

        {feedback && (
          <p className={styles.errorMessage} role="alert">
            {feedback.message}
          </p>
        )}

        <nav className={styles.filters} aria-label="Filtrar notificaciones">
          {(
            [
              ["all", "Todas"],
              ["orders", "Pedidos"],
              ["messages", "Mensajes"],
            ] as const
          ).map(([value, label]) => (
            <button
              className={`${styles.filterChip} ${
                filter === value ? styles.filterChipActive : ""
              }`}
              type="button"
              key={value}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </nav>

        {showEmptyList ? (
          <section className={styles.emptyState}>
            <Bell size={54} strokeWidth={1.6} aria-hidden="true" />
            <h2>Aún no tienes notificaciones nuevas</h2>
            <p>{emptyDescription}</p>
          </section>
        ) : showEmptyCategory ? (
          <p className={styles.emptyCategory}>
            No hay notificaciones en esta categoría.
          </p>
        ) : (
          <ul className={styles.notificationList}>
            {filteredNotifications.map((notification) => {
              const category = getNotificationCategory(notification.link, role);
              const NotificationIcon = getCategoryIcon(category, role);
              const isBusy = busyAction === notification.id;

              return (
                <li
                  className={`${styles.notificationCard} ${
                    notification.isRead ? styles.read : styles.unread
                  }`}
                  key={notification.id}
                >
                  <button
                    className={styles.notificationMain}
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleMarkRead(notification)}
                    aria-label={`${notification.title}. ${notification.message}`}
                  >
                    <span
                      className={`${styles.iconCircle} ${
                        category === "messages"
                          ? styles.messageIcon
                          : category === "orders"
                            ? styles.orderIcon
                            : styles.otherIcon
                      }`}
                      aria-hidden="true"
                    >
                      <NotificationIcon size={20} strokeWidth={2} />
                      {!notification.isRead && (
                        <span className={styles.unreadDot} />
                      )}
                    </span>
                    <span className={styles.notificationContent}>
                      <span className={styles.notificationTitle}>
                        {notification.title}
                      </span>
                      <span className={styles.notificationMessage}>
                        {notification.message}
                      </span>
                    </span>
                    <time
                      className={styles.date}
                      dateTime={notification.createdAt}
                    >
                      {getDateLabel(notification.createdAt)}
                    </time>
                  </button>
                  <button
                    className={styles.deleteButton}
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => handleDelete(notification.id)}
                    aria-label={`Eliminar notificación: ${notification.title}`}
                  >
                    <Trash2 size={18} aria-hidden="true" />
                    {isBusy && (
                      <span className={styles.visuallyHidden}>
                        Procesando
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
