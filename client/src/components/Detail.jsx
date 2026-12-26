import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router";
import { Link } from "react-router-dom";
import { cleanDetail, recipeDetail } from "../redux/actions";
import styles from "./Detail.module.css";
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

  const recipe =
    detailedRecipe && detailedRecipe.length > 0 ? detailedRecipe[0] : null;
  const clampedScore = Math.max(
    0,
    Math.min(100, Number(recipe?.healthScore) || 0)
  );

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link to="/home" className={styles.backLink}>
          <span aria-hidden="true">←</span> Back to Recipes
        </Link>

        {loading ? (
          <Loading />
        ) : error ? (
          <div className={styles.errorCard} role="alert">
            <h1 className={styles.errorTitle}>Could not load recipe</h1>
            <p className={styles.errorText}>{error}</p>
            <Link to="/home" className={styles.primaryLink}>
              Back to Home
            </Link>
          </div>
        ) : recipe ? (
          <article className={styles.article}>
            <section className={styles.hero}>
              <div className={styles.imageWrap}>
                <img
                  src={recipe.image}
                  alt={recipe.title}
                  className={styles.image}
                />
              </div>

              <div className={styles.meta}>
                <h1 className={styles.title}>{recipe.title}</h1>

                {recipe.creditsText && (
                  <p className={styles.credits}>By {recipe.creditsText}</p>
                )}

                <div className={styles.scoreCard}>
                  <div className={styles.scoreHeader}>
                    <span className={styles.scoreLabel}>Healthy Food level</span>
                    <span className={styles.scoreValue}>{clampedScore}/100</span>
                  </div>
                  <div
                    className={styles.scoreTrack}
                    role="progressbar"
                    aria-valuenow={clampedScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Health score"
                  >
                    <div
                      className={styles.scoreFill}
                      style={{ width: `${clampedScore}%` }}
                    />
                  </div>
                </div>

                {recipe.diets && recipe.diets.length > 0 && (
                  <div className={styles.tagSection}>
                    <h2 className={styles.tagHeading}>Diet types</h2>
                    <ul className={styles.tags}>
                      {recipe.diets.map((d, index) => {
                        const label = typeof d === "string" ? d : d?.title;
                        if (!label) return null;
                        return (
                          <li
                            key={d.id || label || index}
                            className={styles.dietPill}
                          >
                            {label}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {recipe.dishTypes && recipe.dishTypes.length > 0 && (
                  <div className={styles.tagSection}>
                    <h2 className={styles.tagHeading}>Dish types</h2>
                    <ul className={styles.tags}>
                      {recipe.dishTypes.map((dt, index) => (
                        <li key={`${dt}-${index}`} className={styles.dishPill}>
                          {dt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>

            <section className={styles.contentGrid}>
              <div className={styles.contentCard}>
                <h2 className={styles.sectionTitle}>Summary</h2>
                <div
                  className={styles.richText}
                  dangerouslySetInnerHTML={{ __html: recipe.summary || "" }}
                />
              </div>

              <div className={styles.contentCard}>
                <h2 className={styles.sectionTitle}>Instructions</h2>
                {Array.isArray(recipe.analyzedInstructions) ? (
                  recipe.analyzedInstructions.length > 0 ? (
                    <ol className={styles.richText}>
                      {recipe.analyzedInstructions.map((step, index) => (
                        <li key={index}>{typeof step === "string" ? step : step?.step || ""}</li>
                      ))}
                    </ol>
                  ) : (
                    <p className={styles.richText}>No instructions provided.</p>
                  )
                ) : (
                  <div
                    className={styles.richText}
                    dangerouslySetInnerHTML={{
                      __html: recipe.analyzedInstructions || "No instructions provided.",
                    }}
                  />
                )}
              </div>
            </section>
          </article>
        ) : (
          <Loading />
        )}
      </div>
    </main>
  );
}
