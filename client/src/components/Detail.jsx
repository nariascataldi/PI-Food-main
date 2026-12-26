import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { Link } from "react-router-dom";
import { cleanDetail, recipeDetail } from "../redux/actions";
import style from "./Detail.module.css";
import Loading from "./Loading";

export default function RecipeDetail() {
  const dispatch = useDispatch();
  const { id } = useParams();
  const detailedRecipe = useSelector((state) => state.detail);
  const loading = useSelector((state) => state.loading);
  const error = useSelector((state) => state.error);

  useEffect(() => {
    dispatch(recipeDetail(id));
    return () => dispatch(cleanDetail());
  }, [dispatch, id]);

  const recipe = detailedRecipe && detailedRecipe.length > 0 ? detailedRecipe[0] : null;

  return (
    <div className={style.component}>
      {loading ? (
        <div className={style.loading}>
          <Loading />
        </div>
      ) : error ? (
        <div className={style.detailContainer}>
          <p className={style.p}>{error}</p>
          <Link to='/home'>
            <h3 className={style.h3}>Back to Home</h3>
          </Link>
        </div>
      ) : recipe ? (
        <div>
          <Link to='/home'>
            <h1 className={style.title}>{recipe.title}</h1>
          </Link>
          <div className={style.imgContainer}>
            <img
              src={recipe.image}
              alt='img not found'
              width="500px"
              height="400px"
              className={style.img}
            />
          </div>
          <div className={style.detailContainer}>
            <h3 className={style.h3}>Healthy Food level: {recipe.healthScore}</h3>
            {recipe.dishTypes && recipe.dishTypes.length > 0 && (
              <>
                <h3 className={style.h3}>Dish types:</h3>
                <ul className={style.p}>
                  {recipe.dishTypes.map((dt, index) => (
                    <li key={`${dt}-${index}`} className={style.li}>
                      {dt}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h3 className={style.h3}>Instructions:</h3>
            <p
              className={style.p}
              dangerouslySetInnerHTML={{ __html: recipe.analyzedInstructions }}
            ></p>
            <h3 className={style.h3}>Summary:</h3>
            <p
              className={style.p}
              dangerouslySetInnerHTML={{ __html: recipe.summary }}
            ></p>
            <h3 className={style.h3}>Diet types:</h3>
            <ul className={style.p}>
              {recipe.diets?.map((d, index) => (
                <li key={d.id || d.title || index} className={style.li}>
                  {d.title || d}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className={style.loading}>
          <Loading />
        </div>
      )}
    </div>
  );
}
