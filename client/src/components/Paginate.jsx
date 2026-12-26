import React from "react";
import styles from "./Paginate.module.css";

export default function Paginate({ recipesPerPage, allRecipes, paginate, currentPage }) {
  const pageNumber = [];
  for (let i = 1; i <= Math.ceil(allRecipes / recipesPerPage); i++) {
    pageNumber.push(i);
  }

  if (pageNumber.length === 0) {
    return null;
  }

  return (
    <nav className={styles.nav} aria-label="Pagination">
      <ul className={styles.list}>
        {pageNumber.map((number) => {
          const isActive = currentPage === number;
          return (
            <li className={styles.item} key={number}>
              <button
                type="button"
                className={`${styles.button} ${isActive ? styles.active : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => paginate(number)}
              >
                {number}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
