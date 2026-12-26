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

export default function Home() {
  const dispatch = useDispatch();
  const allRecipes = useSelector((state) => state.recipes);
  const diets = useSelector((state) => state.diets);
  const loading = useSelector((state) => state.loading);
  const error = useSelector((state) => state.error);
  const [currentPage, setCurrentPage] = useState(1);
  const [recipesPerPage] = useState(9);
  const indexOfLastRecipe = currentPage * recipesPerPage;
  const indexOfFirstRecipe = indexOfLastRecipe - recipesPerPage;
  const currentRecipes = allRecipes?.slice(indexOfFirstRecipe, indexOfLastRecipe);
  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber);
  };
  const [, setSort] = useState('');

  useEffect(() => {
    dispatch(getRecipes());
    dispatch(getDiets());
  }, [dispatch]);

  function handleClick(e) {
    e.preventDefault();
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

  return (
    <div className={styles.bodyHome}>
      {loading && <Loading />}
      <div className={styles.navBar}>
        <div className={styles.navBar_f1}>
          <div className={styles.create_reload}>
            <div className={styles.create}>
              <Link to='/recipe'>
                <button className={styles.bCrear} id='hC'>Create recipes</button>
              </Link>
            </div>
            <div className={styles.reload}>
              <button onClick={(e) => handleClick(e)}>Reload recipes</button>
            </div>
          </div>
          <div className={styles.titlec}>
            <h1 className={styles.title}>Recipes</h1>
          </div>
          <div className={styles.searchBar}>
            <SearchBar />
          </div>
        </div>
        <div className={styles.navBar_f2}>
          <div className={styles.filter}>
            <div>
              <select onChange={(e) => handleSort(e)} defaultValue='default' key='sort' className={styles.filters}>
                <option value="default" disabled>Alphabetical order</option>
                <option value='asc'>A-Z</option>
                <option value='des'>Z-A</option>
              </select>
              <select onChange={(e) => handleOrderHScore(e)} defaultValue='default' key='sortHS' className={styles.filters}>
                <option value="default" disabled>Health Score order</option>
                <option value='asc'>Higher</option>
                <option value='des'>Lower</option>
              </select>
              <select onChange={(e) => handleFilterTypes(e)} key='types' className={styles.filters} defaultValue='default'>
                <option value="default" disabled>Types of diets</option>
                <option value='All'>All</option>
                {diets && diets.map((d) => (
                  <option value={d.title} key={d.id || d.title}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={styles.food}>
            <img src={cooking} alt='cooking' width="50px" />
          </div>
        </div>
        <div className={styles.navBar_f3}>
          <div className={styles.paginate}>
            <Paginate
              recipesPerPage={recipesPerPage}
              allRecipes={allRecipes?.length}
              paginate={paginate}
            />
          </div>
        </div>
      </div>
      <div className={styles.conteiner}>
        {error && <p>{error}</p>}
        <div className={styles.listRecipes}>
          {currentRecipes?.length > 0 ? (
            currentRecipes.map((card) => (
              <Cards
                diet={card.diets}
                id={card.id}
                key={card.id}
                title={card.title}
                image={
                  card.image
                    ? card.image
                    : 'https://i.pinimg.com/originals/66/88/f8/6688f8dc71df44c68bd0cf0eb1f5ee8c.jpg'
                }
                creditsText={card.creditsText}
              />
            ))
          ) : (
            !loading && (
              <Link to='/recipe'>
                <h2>Nothing at all, create please</h2>
              </Link>
            )
          )}
        </div>
      </div>
    </div>
  );
}
