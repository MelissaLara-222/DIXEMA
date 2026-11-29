"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import ChatWindow from "./ChatWindow";
import "../styles/chat.css";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const hiddenOnRoute =
    pathname === "/carrito" ||
    pathname === "/forma_de_pago" ||
    pathname === "/pedido" ||
    pathname.startsWith("/pedido/");

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOpenChat = () => {
      if (!hiddenOnRoute) setOpen(true);
    };

    window.addEventListener("dixema:open-chat", handleOpenChat);
    return () =>
      window.removeEventListener("dixema:open-chat", handleOpenChat);
  }, [hiddenOnRoute]);

  if (hiddenOnRoute) return null;

  return (
    <>
      {/* BOTÓN FLOTANTE */}
      <div
        className="chat-bubble"
        onClick={() => setOpen(!open)}
      >
        <i className="bx bx-message-dots"></i>
      </div>

      {/* VENTANA */}
      {open && (
        <div className="chat-overlay">
          <ChatWindow onClose={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}