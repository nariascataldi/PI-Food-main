import React, { useState } from "react";
import { useDispatch } from "react-redux";
import styles from "./SearchBar.module.css";
import { getRecipesTitle } from "../redux/actions";

export default function SearchBar() {
  const dispatch = useDispatch();
  const [title, setTitle] = useState("");

  function handleInputChange(e) {
    setTitle(e.target.value);
  }

  function handleSubmit(e) {
    e.preventDefault();
    dispatch(getRecipesTitle(title));
    setTitle("");
  }

  return (
    <form className={styles.searchForm} onSubmit={handleSubmit} role="search">
      <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        type="text"
        value={title}
        placeholder="Search..."
        aria-label="Search recipes"
        onChange={handleInputChange}
        className={styles.input}
      />
      <button className={styles.button} type="submit">
        Search
      </button>
    </form>
  );
}
