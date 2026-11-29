"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { handleLogout } from "../app/actions";
import { logoutUser } from "@/actions/auth";
import Image from "next/image";
import { useShop } from "../context/ShopContext";
import styles from "../app/iniciousuarios/iniciousuarios.module.css";

/** @param {{ onSearch?: (value: string) => void }} props */
export default function Navbar(props = {}) {
  const { onSearch } = props;
  const { favorites } = useShop();
  const pathname = usePathname();
  const navRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const canSearch = typeof onSearch === "function";
  const isActiveLink = (href) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const navLinkClassName = (href) =>
    `${styles.navLink}${isActiveLink(href) ? ` ${styles.activeNavLink}` : ""}`;

  const closePanels = () => {
    setMenuOpen(false);
    setSearchOpen(false);
  };

  const handleSearchChange = (event) => {
    const value = event.target.value;
    setSearchValue(value);
    onSearch?.(value);
  };

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !searchOpen) return;

    const handlePointerDown = (event) => {
      if (!navRef.current?.contains(event.target)) {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, searchOpen]);

  return (
    <nav className={styles.nav} ref={navRef}>
      {/* FILA SUPERIOR */}
      <div className={styles.navTop}>
        <div className={styles.navLeft}>
          <Link href="/iniciousuarios" className={styles.navlogo}>
            <Image
              src="/images/logo-dixema.png"
              alt="logo"
              className={styles.navimage}
              width={100}
              height={100}
            />
            <h2 className={styles.logotext}>DIXEMA</h2>
          </Link>
        </div>

        {canSearch && (
          <div className={styles.navCenter}>
            <div className={styles.searchContainer}>
              <input
                className={styles.searchInput}
                type="text"
                placeholder="Buscar productos..."
                value={searchValue}
                onChange={handleSearchChange}
              />
              <button
                type="button"
                className={styles.searchButton}
                aria-label="Buscar productos"
              >
                <i className="bx bx-search"></i>
              </button>
            </div>
          </div>
        )}

        <div className={styles.navRight}>
          {/* FAVORITOS */}
          <Link
            href="/favoritos"
            className={styles.navIcon}
            style={{ position: "relative" }}
          >
            <i className="bx bx-heart"></i> Favoritos
            {favorites.length > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-5px",
                  right: "-10px",
                  background: "red",
                  color: "white",
                  borderRadius: "50%",
                  fontSize: "12px",
                  width: "18px",
                  height: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {favorites.length}
              </span>
            )}
          </Link>

          {/* COMPRAS */}
          <Link href="/carrito" className={styles.navIcon}>
            <i className="bx bx-cart"></i> Mis compras
          </Link>

          {/* USUARIO */}
          <div className={styles.userInfo}>
            <button
              onClick={() => logoutUser("/login_usuario")}
              className={styles.btnlogout}
            >
              Cerrar Sesión
            </button>
          </div>
        </div>

        <div className={styles.mobileControls}>
          {canSearch && (
            <button
              type="button"
              className={styles.mobileActionButton}
              aria-label={searchOpen ? "Cerrar búsqueda" : "Abrir búsqueda"}
              aria-expanded={searchOpen}
              aria-controls="buyer-navbar-search"
              onClick={() => {
                setSearchOpen((isOpen) => !isOpen);
                setMenuOpen(false);
              }}
            >
              <Search size={22} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className={styles.mobileActionButton}
            aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={menuOpen}
            aria-controls="buyer-navbar-menu"
            onClick={() => {
              setMenuOpen((isOpen) => !isOpen);
              setSearchOpen(false);
            }}
          >
            {menuOpen ? (
              <X size={24} aria-hidden="true" />
            ) : (
              <Menu size={24} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {canSearch && (
        <div
          className={styles.mobileSearchPanel}
          id="buyer-navbar-search"
          hidden={!searchOpen}
        >
          <input
            className={styles.mobileSearchInput}
            type="text"
            placeholder="Buscar productos..."
            value={searchValue}
            onChange={handleSearchChange}
          />
        </div>
      )}

      {/* FILA INFERIOR */}
      <ul
        className={`${styles.navBottom} ${
          menuOpen ? styles.navBottomOpen : ""
        }`}
        id="buyer-navbar-menu"
        onClick={closePanels}
      >
        <li>
          <Link
            href="/iniciousuarios"
            className={navLinkClassName("/iniciousuarios")}
            aria-current={
              isActiveLink("/iniciousuarios") ? "page" : undefined
            }
          >
            <i className="bx bx-home"></i> Inicio
          </Link>
        </li>

        <li>
          <Link
            href="/perfilusuario"
            className={navLinkClassName("/perfilusuario")}
            aria-current={isActiveLink("/perfilusuario") ? "page" : undefined}
          >
            <i className="bx bx-user"></i> Perfil
          </Link>
        </li>

        <li>
          <Link
            href="/notificaciones"
            className={navLinkClassName("/notificaciones")}
            aria-current={isActiveLink("/notificaciones") ? "page" : undefined}
          >
            <i className="bx bx-bell"></i> Notificaciones
            <span className={styles.notificationBadge}>0</span>
          </Link>
        </li>

        <li className={styles.mobileOnlyNavItem}>
          <Link
            href="/favoritos"
            className={navLinkClassName("/favoritos")}
            style={{ position: "relative" }}
            aria-current={isActiveLink("/favoritos") ? "page" : undefined}
          >
            <i className="bx bx-heart"></i> Favoritos
            {favorites.length > 0 && (
              <span className={styles.mobileFavoriteBadge}>
                {favorites.length}
              </span>
            )}
          </Link>
        </li>

        <li className={styles.mobileOnlyNavItem}>
          <Link
            href="/carrito"
            className={navLinkClassName("/carrito")}
            aria-current={isActiveLink("/carrito") ? "page" : undefined}
          >
            <i className="bx bx-cart"></i> Mis compras
          </Link>
        </li>

        <li>
          <Link
            href="/categorias"
            className={navLinkClassName("/categorias")}
            aria-current={isActiveLink("/categorias") ? "page" : undefined}
          >
            <i className="bx bx-grid-alt"></i> Categorías
          </Link>
        </li>

        <li className={styles.mobileOnlyNavItem}>
          <button
            type="button"
            className={`${styles.navLink} ${styles.mobileLogout}`}
            onClick={() => logoutUser("/login_usuario")}
          >
            Cerrar Sesión
          </button>
        </li>
      </ul>
    </nav>
  );
}
