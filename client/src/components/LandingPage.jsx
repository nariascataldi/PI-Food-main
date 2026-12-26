import React from "react";
import { Link } from "react-router-dom";
import styles from "./LandingPage.module.css";

function LandingPage() {
  return (
    <main className={styles.landing}>
      <div className={styles.overlay} />
      <section className={styles.content}>
        <span className={styles.eyebrow}>Culinary Explorer</span>
        <h1 className={styles.title}>Discover Wholesome Recipes</h1>
        <p className={styles.subtitle}>
          Explore curated dishes from around the world, filter by dietary
          preferences, compare health scores, and share your own creations.
        </p>
        <div className={styles.actions}>
          <Link to="/home" className={styles.cta}>
            Recetas
            <span aria-hidden="true" className={styles.ctaArrow}>→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}

export default LandingPage;
