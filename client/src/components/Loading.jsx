import React from "react";
import styles from "./Loading.module.css";

export default function Loading() {
  return (
    <div className={styles.wrapper} role="status" aria-live="polite">
      <div className={styles.spinner} aria-hidden="true" />
      <p className={styles.label}>Loading recipes...</p>
    </div>
  );
}
