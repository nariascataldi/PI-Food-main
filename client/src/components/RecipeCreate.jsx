import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { getDiets } from "../redux/actions";
import styles from "./RecipeCreate.module.css";
import axios from "axios";

function validate(post) {
  let imgValidate = /(https?:\/\/.*\.(?:png|jpg))/;
  let testTitle = /^[A-Z][a-z][^$()!¡@#/=¿{}?*%&|<>#]*$/;
  let errors = {};

  if (!post.title) {
    errors.title = "Enter recipe name";
  } else if (!testTitle.test(post.title)) {
    errors.title =
      'Start the title with capital letter. Only characters "":.,_- are accepted';
  }

  if (!post.summary) {
    errors.summary = "Write a short summary";
  } else if (100 <= post.summary.length) {
    errors.summary = "Not exceed 100 characters";
  } else if (!testTitle.test(post.summary)) {
    errors.summary =
      'Start summary with capital letter. Only characters "":.,_- are accepted';
  }

  if (!post.creditsText) {
    errors.creditsText = "Enter who the Honors are for";
  } else if (!testTitle.test(post.creditsText)) {
    errors.creditsText =
      'Start with capital letter. Only characters "":.,_- are accepted';
  }

  if (!post.healthScore || post.healthScore < 0 || post.healthScore > 100) {
    errors.healthScore = "Enter a value from 0 to 100";
  }

  if (!post.analyzedInstructions.length) {
    errors.analyzedInstructions =
      "Write a series of steps on how to cook the recipe";
  } else if (!testTitle.test(post.analyzedInstructions)) {
    errors.analyzedInstructions =
      'Start with capital letter. Only characters "":.,_- are accepted';
  }

  if (!post.image || !imgValidate.test(post.image)) {
    errors.image =
      "Enter the URL of a representative image in jpg or png format";
  }

  if (!post.diet.length) {
    errors.diet = "Choose at least one type of diet";
  }
  return errors;
}

const initialPostState = {
  title: "",
  summary: "",
  creditsText: "",
  healthScore: 0,
  analyzedInstructions: [],
  image: "",
  diet: [],
};

export default function RecipeCreate() {
  const dispatch = useDispatch();
  const diet = useSelector((state) => state.diets);
  const [errors, setErrors] = useState({});
  const [post, setPost] = useState(initialPostState);

  useEffect(() => {
    dispatch(getDiets());
  }, [dispatch]);

  function handleInputChange(e) {
    const updatedPost = {
      ...post,
      [e.target.name]: e.target.value,
    };
    setPost(updatedPost);
    setErrors(validate(updatedPost));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(post);
    setErrors(validationErrors);
    if (Object.values(validationErrors).length > 0) {
      alert("Por favor rellenar todos los campos");
      return;
    }
    try {
      await axios.post("/recipes", post);
      alert("¡Receta creada con éxito!");
      setPost(initialPostState);
      setErrors({});
    } catch (error) {
      alert("Error creating recipe");
    }
  }

  function handleSteps(e) {
    const steps = e.target.value ? [...new Set([e.target.value])] : [];
    const updatedPost = {
      ...post,
      analyzedInstructions: steps,
    };
    setPost(updatedPost);
    setErrors(validate(updatedPost));
  }

  function handleSelectDiets(e) {
    const updatedDiets = post.diet.includes(e.target.value)
      ? post.diet
      : Array.from(new Set([...post.diet, e.target.value]));
    const updatedPost = {
      ...post,
      diet: updatedDiets,
    };
    setPost(updatedPost);
    setErrors(validate(updatedPost));
  }

  function handleDietDelete(dietToRemove) {
    const updatedDiets = post.diet.filter((element) => element !== dietToRemove);
    const updatedPost = {
      ...post,
      diet: updatedDiets,
    };
    setPost(updatedPost);
    setErrors(validate(updatedPost));
  }

  const showImagePreview = Boolean(post.image && !errors.image);

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>New Recipe</span>
          <h1 className={styles.title}>Please fill in all the fields</h1>
          <p className={styles.subtitle}>
            Share a recipe with the community including summary, health score,
            step-by-step instructions, and diet tags.
          </p>
        </div>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.gridTwo}>
            <div className={styles.field}>
              <label htmlFor="recipe-title" className={styles.label}>
                Title
              </label>
              <input
                id="recipe-title"
                type="text"
                value={post.title}
                name="title"
                placeholder="e.g. Lemon Risotto"
                onChange={handleInputChange}
                className={`${styles.input} ${errors.title ? styles.inputError : ""}`}
              />
              {errors.title && (
                <p className={styles.errorText} role="alert">
                  {errors.title}
                </p>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="recipe-score" className={styles.label}>
                Health Score (0–100)
              </label>
              <input
                id="recipe-score"
                type="number"
                min="0"
                max="100"
                value={post.healthScore}
                name="healthScore"
                onChange={handleInputChange}
                className={`${styles.input} ${
                  errors.healthScore ? styles.inputError : ""
                }`}
              />
              {errors.healthScore && (
                <p className={styles.errorText} role="alert">
                  {errors.healthScore}
                </p>
              )}
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="recipe-summary" className={styles.label}>
              Summary
            </label>
            <input
              id="recipe-summary"
              type="text"
              value={post.summary}
              name="summary"
              placeholder="A brief description under 100 characters"
              onChange={handleInputChange}
              className={`${styles.input} ${errors.summary ? styles.inputError : ""}`}
            />
            {errors.summary && (
              <p className={styles.errorText} role="alert">
                {errors.summary}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="recipe-credits" className={styles.label}>
              Applause for (Credits)
            </label>
            <textarea
              id="recipe-credits"
              rows={2}
              value={post.creditsText}
              name="creditsText"
              placeholder="Who inspired this dish?"
              onChange={handleInputChange}
              className={`${styles.textarea} ${
                errors.creditsText ? styles.inputError : ""
              }`}
            />
            {errors.creditsText && (
              <p className={styles.errorText} role="alert">
                {errors.creditsText}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="recipe-image" className={styles.label}>
              Image URL (.jpg or .png)
            </label>
            <input
              id="recipe-image"
              type="text"
              value={post.image}
              name="image"
              placeholder="https://example.com/dish.jpg"
              onChange={handleInputChange}
              className={`${styles.input} ${errors.image ? styles.inputError : ""}`}
            />
            {errors.image && (
              <p className={styles.errorText} role="alert">
                {errors.image}
              </p>
            )}
            {showImagePreview && (
              <div className={styles.previewWrap}>
                <img
                  src={post.image}
                  alt="Recipe preview"
                  className={styles.previewImg}
                />
              </div>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="recipe-instructions" className={styles.label}>
              Instructions
            </label>
            <textarea
              id="recipe-instructions"
              rows={4}
              value={post.analyzedInstructions}
              name="analyzedInstructions"
              placeholder="Step-by-step cooking instructions"
              onChange={handleSteps}
              className={`${styles.textarea} ${
                errors.analyzedInstructions ? styles.inputError : ""
              }`}
            />
            {errors.analyzedInstructions && (
              <p className={styles.errorText} role="alert">
                {errors.analyzedInstructions}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="recipe-diets" className={styles.label}>
              Diet types
            </label>
            <select
              id="recipe-diets"
              onChange={handleSelectDiets}
              defaultValue="default"
              className={`${styles.select} ${errors.diet ? styles.inputError : ""}`}
            >
              <option value="default" disabled>
                Choose diets
              </option>
              {diet &&
                diet.map((d) => (
                  <option value={d.title} key={d.id || d.title}>
                    {d.title}
                  </option>
                ))}
            </select>
            {errors.diet && (
              <p className={styles.errorText} role="alert">
                {errors.diet}
              </p>
            )}

            {post.diet.length > 0 && (
              <div className={styles.chips}>
                {post.diet.map((d) => (
                  <div key={d} className={styles.chip}>
                    <span className={styles.chipLabel}>{d}</span>
                    <button
                      type="button"
                      onClick={() => handleDietDelete(d)}
                      className={styles.chipRemove}
                      aria-label={`Remove ${d}`}
                    >
                      X
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.actions}>
            <Link to="/home" className={styles.backButton}>
              Back
            </Link>
            <button
              type="submit"
              className={styles.submitButton}
              disabled={!post.title}
            >
              Submit!
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
