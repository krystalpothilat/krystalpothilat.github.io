import React from "react";
import styles from "../styles/SectionComplete.module.css";

export default function SectionComplete({ sectionLabel, onDone }) {
  return (
    <div className={styles.container} role="status" onAnimationEnd={onDone}>
      ✓ {sectionLabel} Complete!
    </div>
  );
}
