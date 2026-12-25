import React, { useEffect, useRef, useState } from "react";
import { INSTRUCTION_STEPS } from "../../data/instructions.js";
import { useSpotlight } from "../../hooks/useSpotlight.js";
import styles from "../../styles/Instructions.module.css";

export default function Instructions({ onClose }) {
  const [stepIndex, setStepIndex] = useState(0);
  const cardRef = useRef(null);
  const nextRef = useRef(null);

  const step = INSTRUCTION_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === INSTRUCTION_STEPS.length - 1;
  const { box, card } = useSpotlight(step.target, cardRef);

  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, [stepIndex]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className={`${styles.overlay} ${box ? "" : styles.dimmed}`}>
      {box && <div className={styles.ring} style={box} />}

      <div
        ref={cardRef}
        className={styles.card}
        // transparent, not hidden: a hidden button can't take focus
        style={card ?? { opacity: 0 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="instructions-title"
        aria-describedby="instructions-body"
      >
        <h2 id="instructions-title" className={styles.title}>
          {step.title}
        </h2>

        <div id="instructions-body" className={styles.body}>
          {step.text && <p>{step.text}</p>}
          {step.items && (
            <ul className={styles.items}>
              {step.items.map(({ name, text, tone }) => (
                <li key={name}>
                  <strong data-tone={tone}>{name}</strong> {text}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.footer}>
          <Progress current={stepIndex} />
          <div className={styles.actions}>
            {!isLast && (
              <button onClick={onClose} className={styles.skip}>
                {isFirst ? "Skip, I know how this works" : "Skip"}
              </button>
            )}
            {!isFirst && (
              <button
                onClick={() => setStepIndex((i) => i - 1)}
                className={styles.button}
              >
                Back
              </button>
            )}
            <button
              ref={nextRef}
              onClick={isLast ? onClose : () => setStepIndex((i) => i + 1)}
              className={`${styles.button} ${styles.primary}`}
            >
              {step.next ?? "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// One tulip per step, colored in as you go
function Progress({ current }) {
  return (
    <div
      className={styles.progress}
      role="img"
      aria-label={`Step ${current + 1} of ${INSTRUCTION_STEPS.length}`}
    >
      {INSTRUCTION_STEPS.map(({ id }, i) => (
        <svg
          key={id}
          viewBox="0 0 20 32"
          className={i <= current ? styles.bloomed : undefined}
        >
          <path className={styles.stem} d="M10 16 C10.6 21 9.4 26 10 31" />
          <path className={styles.stem} d="M10 28 C13 27 15.5 24 16 20" />
          <path
            className={styles.petals}
            d="M3 4 C5 5 6 6 6.7 7.4 C7.5 5 8.7 3 10 1.5 C11.4 3 12.6 5 13.3 7.4 C14 6 15 5 17 4 C18 11 15.5 16.5 10 16.5 C4.5 16.5 2 11 3 4 Z"
          />
        </svg>
      ))}
    </div>
  );
}
