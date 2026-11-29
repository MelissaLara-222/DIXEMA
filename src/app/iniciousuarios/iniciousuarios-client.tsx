"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../componentes/Navbar";
import Footer from "../../componentes/Footer";
import { useShop } from "../../context/ShopContext";
import styles from "./iniciousuarios.module.css";

export type ProductoInicio = {
  id: string;
  title: string;
  price: string;
  img: string;
  category: string;
  description: string;
  gallery: string[];
  specs: string[];
};

export type CategoriaInicio = {
  id: string;
  name: string;
  items: number;
  img: string;
};

type Props = {
  products: ProductoInicio[];
  categories: CategoriaInicio[];
};

export default function IniciousuariosClient({
  products,
  categories,
}: Props) {
  const router = useRouter();
  const { addToFavorites, favorites } = useShop();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todo");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] =
    useState<ProductoInicio | null>(products[0] ?? null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextImage = () => {
    if (selectedProduct && selectedProduct.gallery.length > 0) {
      setCurrentIndex((prev) => (prev + 1) % selectedProduct.gallery.length);
    }
  };

  const prevImage = () => {
    if (selectedProduct && selectedProduct.gallery.length > 0) {
      setCurrentIndex((prev) =>
        prev === 0 ? selectedProduct.gallery.length - 1 : prev - 1,
      );
    }
  };

  const filteredProducts = products.filter((prod) => {
    const matchesSearch = prod.title
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCategory =
      selectedCategory === "Todo" || prod.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  useEffect(() => {
    if (activeCardId) {
      const timer = setTimeout(() => setActiveCardId(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [activeCardId]);

  return (
    <div className={styles.homeWrapper}>
      <Navbar onSearch={setSearchTerm} />

      {/* PUBLICIDAD */}
      <div className={styles.wrapper}>
        <div
          className={styles.inner}
          style={{ "--quantity": 14 } as CSSProperties}
        >
          {[...Array(14)].map((_, i) => (
            <div
              key={i}
              className={styles.card}
              style={
                {
                  "--index": i,
                  "--color-card": "142, 249, 252",
                } as CSSProperties
              }
            >
              <div className={styles.img}>
                <img src={`/img/pub${(i % 4) + 1}.png`} alt="Publicidad" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CATEGORIAS */}
      <div className={styles.productCategoryContainer}>
        <span className={styles.sectionCategoryText}>Categorías</span>

        <div className={styles.productCategoryWrapper}>
          {categories.slice(0, 5).map((cat) => (
            <div
              key={cat.id}
              className={styles.productCategory}
              onClick={() => setSelectedCategory(cat.name)}
            >
              <div className={styles.productCategoryImageSection}>
                <img src={cat.img} alt={cat.name} />
              </div>

              <div className={styles.productCategoryDescSection}>
                <span className={styles.productCategoryType}>{cat.name}</span>
                <span className={styles.productCategoryNumber}>
                  {cat.items} items
                </span>
              </div>
            </div>
          ))}

          <div
            className={styles.productCategory}
            onClick={() => router.push("/categorias")}
          >
            <div className={styles.productCategoryImageSection}>
              <img src="/img/cuadernos.png" alt="Todo" />
            </div>

            <div className={styles.productCategoryDescSection}>
              <span className={styles.productCategoryType}>Todo</span>
              <span className={styles.productCategoryNumber}>Ver todas</span>
            </div>
          </div>
        </div>
      </div>

      {/* PRODUCTOS */}
      <section className={styles.products}>
        <span className={styles.sectionCategoryText}>Productos</span>

        {products.length === 0 ? (
          <p className={styles.emptyProducts}>Aún no hay productos disponibles</p>
        ) : (
          <div className={styles.productsGrid}>
            {filteredProducts.map((prod) => {
              const isFavorite = favorites.some((fav) => fav.id === prod.id);

              return (
                <div
                  key={prod.id}
                  className={`${styles.pCard} ${
                    activeCardId === prod.id ? styles.isOpen : ""
                  }`}
                  onClick={() => setActiveCardId(prod.id)}
                >
                  <div className={styles.pCardImage}>
                    <img src={prod.img} alt={prod.title} />
                  </div>

                  <div className={styles.pCardContent}>
                    <h3 className={styles.pCardTitle}>{prod.title}</h3>

                    <div className={styles.cardActions}>
                      <button
                        className={`${styles.btn} ${styles.details}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProduct(prod);
                          setCurrentIndex(0);
                          setIsModalOpen(true);
                        }}
                      >
                        Ver detalles
                      </button>
                    </div>

                    <div className={styles.pCardFooter}>
                      <span className={styles.pCardPrice}>{prod.price}</span>

                      <div
                        className={styles.pCardButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          void addToFavorites(prod.id);
                        }}
                      >
                        <i
                          className={isFavorite ? "bx bxs-heart" : "bx bx-heart"}
                        ></i>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL */}
      {isModalOpen && selectedProduct && (
        <div
          className={`${styles.modalOverlay} ${styles.active}`}
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className={styles.pillModal}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.btnClosePill}
              onClick={() => setIsModalOpen(false)}
            >
              &times;
            </button>

            <div className={styles.modalGallery}>
              <button className={styles.arrowLeft} onClick={prevImage}>
                &#10094;
              </button>
              <button className={styles.arrowRight} onClick={nextImage}>
                &#10095;
              </button>

              <div
                className={styles.imageSlider}
                style={{ transform: `translateX(-${currentIndex * 100}%)` }}
              >
                {selectedProduct.gallery.map((img, index) => (
                  <div className={styles.slide} key={index}>
                    <img
                      src={img}
                      alt={`${selectedProduct.title} ${index}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.modalInfo}>
              <span className={styles.available}>DISPONIBLE</span>

              <h2>{selectedProduct.title}</h2>
              <p>{selectedProduct.description}</p>

              <div>
                {selectedProduct.specs.map((spec, index) => (
                  <div key={index} className={styles.specPill}>
                    {spec}
                  </div>
                ))}
              </div>

              <h3>{selectedProduct.price}</h3>

              <button className={`${styles.btnp} ${styles.detailsp}`}>
                Comprar
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
