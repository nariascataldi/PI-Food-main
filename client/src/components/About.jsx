import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Document, Page, pdfjs } from "react-pdf";
import pdf from "../assets/Curriculum_Nestor2017.pdf";
import styles from "./About.module.css";

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.js`;

export default function About() {
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);

  useEffect(() => {
    const preventContextMenu = (event) => {
      event.preventDefault();
    };
    document.addEventListener("contextmenu", preventContextMenu);
    return () => {
      document.removeEventListener("contextmenu", preventContextMenu);
    };
  }, []);

  function onDocumentLoadSuccess({ numPages: total }) {
    setNumPages(total);
    setPageNumber(1);
  }

  function changePage(offset) {
    setPageNumber((prevPageNumber) => prevPageNumber + offset);
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <NavLink to="/home" className={styles.backLink}>
            <span aria-hidden="true">←</span> Back to Recipes
          </NavLink>
          <h1 className={styles.title}>Néstor Arias</h1>
          <p className={styles.subtitle}>Curriculum Vitae</p>
        </header>

        <section className={styles.viewerCard}>
          <div className={styles.documentWrap}>
            <Document file={pdf} onLoadSuccess={onDocumentLoadSuccess}>
              <Page pageNumber={pageNumber} />
            </Document>
          </div>

          <div className={styles.controls}>
            <span className={styles.pageInfo}>
              Page {pageNumber || (numPages ? 1 : "--")} of {numPages || "--"}
            </span>
            <div className={styles.buttonGroup}>
              <button
                type="button"
                disabled={pageNumber <= 1}
                onClick={() => changePage(-1)}
                className={styles.navButton}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={!numPages || pageNumber >= numPages}
                onClick={() => changePage(1)}
                className={styles.navButton}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
