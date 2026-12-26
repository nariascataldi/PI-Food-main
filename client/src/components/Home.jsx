import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getRecipes,
  getDiets,
  filterRecipesByType,
  orderByName,
  orderByHScore,
} from "../redux/actions";
import { Link } from "react-router-dom";
import Cards from "./Card";
import Paginate from "./Paginate";
import SearchBar from "./SearchBar";
import Loading from "./Loading";

import styles from "./Home.module.css";
import cooking from "../assets/image/cooking.png";

const FALLBACK_IMAGE =
  "https://i.pinimg.com/originals/66/88/f8/6688f8dc71df44c68bd0cf0eb1f5ee8c.jpg";

export default function Home() {
  const dispatch = useDispatch();
  const allRecipes = useSelector((state) => state.recipes);
  const diets = useSelector((state) => state.diets);
  const loading = useSelector((state) => state.loading);
  const error = useSelector((state) => state.error);
  const [currentPage, setCurrentPage] = useState(1);
  const [recipesPerPage] = useState(9);
  const [, setSort] = useState("");

  const indexOfLastRecipe = currentPage * recipesPerPage;
  const indexOfFirstRecipe = indexOfLastRecipe - recipesPerPage;
  const currentRecipes = allRecipes?.slice(indexOfFirstRecipe, indexOfLastRecipe);

  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    dispatch(getRecipes());
    dispatch(getDiets());
  }, [dispatch]);

  function handleClick(e) {
    e.preventDefault();
    setCurrentPage(1);
    dispatch(getRecipes());
  }

  function handleFilterTypes(e) {
    dispatch(filterRecipesByType(e.target.value));
    setCurrentPage(1);
  }

  function handleSort(e) {
    e.preventDefault();
    dispatch(orderByName(e.target.value));
    setCurrentPage(1);
    setSort(`Ordenado ${e.target.value}`);
  }

  function handleOrderHScore(e) {
    e.preventDefault();
    dispatch(orderByHScore(e.target.value));
    setCurrentPage(1);
    setSort(`Ordenado ${e.target.value}`);
  }

  const totalCount = allRecipes?.length || 0;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <img src={cooking} alt="" className={styles.brandIcon} />
            <span className={styles.brandText}>PI-Food</span>
          </Link>

          <div className={styles.searchWrap}>
            <SearchBar />
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              onClick={handleClick}
              className={styles.secondaryButton}
            >
              Reload recipes
            </button>
            <Link to="/recipe" className={styles.primaryButton} id="hC">
              Create recipes
            </Link>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroRow}>
          <div>
            <h1 className={styles.title}>Recipes</h1>
            <p className={styles.subtitle}>
              Browse wholesome dishes, filter by diet, and sort by health score.
            </p>
          </div>
          <span className={styles.countBadge}>
            {totalCount} {totalCount === 1 ? "recipe" : "recipes"}
          </span>
        </section>

        <section className={styles.toolbar} aria-label="Filter and sort recipes">
          <div className={styles.filterGroup}>
            <select
              onChange={handleSort}
              defaultValue="default"
              aria-label="Alphabetical order"
              className={styles.select}
            >
              <option value="default" disabled>
                Alphabetical order
              </option>
              <option value="asc">A-Z</option>
              <option value="des">Z-A</option>
            </select>

            <select
              onChange={handleOrderHScore}
              defaultValue="default"
              aria-label="Health Score order"
              className={styles.select}
            >
              <option value="default" disabled>
                Health Score order
              </option>
              <option value="asc">Higher</option>
              <option value="des">Lower</option>
            </select>

            <select
              onChange={handleFilterTypes}
              defaultValue="default"
              aria-label="Types of diets"
              className={styles.select}
            >
              <option value="default" disabled>
                Types of diets
              </option>
              <option value="All">All</option>
              {diets &&
                diets.map((d) => (
                  <option value={d.title} key={d.id || d.title}>
                    {d.title}
                  </option>
                ))}
            </select>
          </div>
        </section>

        <Paginate
          recipesPerPage={recipesPerPage}
          allRecipes={totalCount}
          paginate={paginate}
          currentPage={currentPage}
        />

        {error && (
          <div className={styles.errorBanner} role="alert">
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <Loading />
        ) : currentRecipes?.length > 0 ? (
          <section className={styles.grid} aria-label="Recipe list">
            {currentRecipes.map((card) => (
              <Cards
                diet={card.diets}
                id={card.id}
                key={card.id}
                title={card.title}
                image={card.image ? card.image : FALLBACK_IMAGE}
                creditsText={card.creditsText}
                healthScore={card.healthScore}
              />
            ))}
          </section>
        ) : (
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>Nothing at all, create please</h2>
            <p className={styles.emptyText}>
              Try reloading the catalog, adjusting your diet filter, or adding a brand-new recipe.
            </p>
            <div className={styles.emptyActions}>
              <button
                type="button"
                onClick={handleClick}
                className={styles.secondaryButton}
              >
                Reload recipes
              </button>
              <Link to="/recipe" className={styles.primaryButton}>
                Create a recipe
              </Link>
            </div>
          </div>
        )}

        {!loading && totalCount > recipesPerPage && (
          <div className={styles.bottomPaginate}>
            <Paginate
              recipesPerPage={recipesPerPage}
              allRecipes={totalCount}
              paginate={paginate}
              currentPage={currentPage}
            />
          </div>
        )}
      </main>
    </div>
  );
}
