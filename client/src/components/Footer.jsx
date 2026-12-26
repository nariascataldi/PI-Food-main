import React from "react";
import { NavLink } from "react-router-dom";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandBlock}>
          <span className={styles.brand}>PI-Food</span>
          <span className={styles.tagline}>Culinary Recipe Explorer</span>
        </div>

        <nav className={styles.nav} aria-label="Footer navigation">
          <NavLink to="/home" className={styles.link}>
            Recipes
          </NavLink>
          <NavLink to="/recipe" className={styles.link}>
            Create Recipe
          </NavLink>
          <NavLink to="/about" className={styles.link}>
            About Me
          </NavLink>
        </nav>
      </div>
    </footer>
  );
}
