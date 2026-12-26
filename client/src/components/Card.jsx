import React from "react";
import { Link } from "react-router-dom";
import styles from "./Card.module.css";

export default function Card({ image, title, diet, id, creditsText, healthScore }) {
  const hasHealthScore = healthScore !== undefined && healthScore !== null;

  return (
    <article className={styles.card}>
      <Link to={`/recipe/${id}`} className={styles.mediaLink} aria-label={title}>
        <div className={styles.media}>
          <img className={styles.image} src={image} alt={title} loading="lazy" />
          {hasHealthScore && (
            <span className={styles.healthBadge} title="Health Score">
              <span aria-hidden="true">♥</span> {healthScore}
            </span>
          )}
        </div>
      </Link>

      <div className={styles.body}>
        <h3 className={styles.title}>
          <Link to={`/recipe/${id}`} className={styles.titleLink}>
            {title}
          </Link>
        </h3>

        {Array.isArray(diet) && diet.length > 0 && (
          <ul className={styles.diets} aria-label="Diet types">
            {diet.map((d, index) => {
              const label = typeof d === "string" ? d : d?.title;
              if (!label) return null;
              return (
                <li className={styles.dietPill} key={`${label}-${index}`}>
                  {label}
                </li>
              );
            })}
          </ul>
        )}

        <div className={styles.footer}>
          {creditsText ? (
            <span className={styles.credits} title={creditsText}>
              By {creditsText}
            </span>
          ) : (
            <span className={styles.creditsMuted}>Community Recipe</span>
          )}
          <Link to={`/recipe/${id}`} className={styles.cta}>
            View Recipe <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
