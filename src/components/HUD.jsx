import React, { useState } from "react";
import { SECTIONS } from "../data/puzzleData.js";
import styles from "../styles/HUD.module.css";

export default function HUD({
  currentSection,
  isZoomedOut,
  onZoomOut,
  onNavigate,
  totalCompletion,
  completedSections,
  onReset,
  showLabels,
  setShowLabels,
  mode,
  onSwitchToInteractive,
  onSwitchToNonInteractive,
  onShowInstructions,
}) {
  const [showMenu, setShowMenu] = useState(false);
  const section = SECTIONS[currentSection];
  const pct = Math.round(totalCompletion * 100);

  return (
    <>
      <div className={styles.topBar}>
        <div className={styles.sectionName}>
          {isZoomedOut ? "Puzzle View" : section?.label || "Puzzle Zone"}
        </div>

        <div className={styles.controls}>
          <div
            className={`${styles.completionPill} ${pct === 100 ? styles.complete : ""}`}
          >
            {pct === 100 ? "Puzzle Complete!" : `${pct}% solved`}
          </div>

          <div
            className={styles.modeSwitch}
            role="group"
            aria-label="Mode"
            data-tour="modes"
          >
            <button
              onClick={onSwitchToInteractive}
              disabled={mode === "interactive"}
              aria-pressed={mode === "interactive"}
              title="Solve the puzzle yourself"
            >
              Play
            </button>
            <button
              onClick={onSwitchToNonInteractive}
              disabled={mode === "noninteractive"}
              aria-pressed={mode === "noninteractive"}
              title="See the finished puzzle and just browse"
            >
              View
            </button>
          </div>

          <div className={styles.buttonGroup} data-tour="buttons">
            <button
              onClick={
                isZoomedOut ? () => onNavigate(currentSection) : onZoomOut
              }
              className={styles.button}
              title={isZoomedOut ? "Zoom back in" : "See full puzzle"}
            >
              {isZoomedOut ? "Zoom In" : "Full Puzzle"}
            </button>
            <button
              onClick={() => setShowLabels((prev) => !prev)}
              className={styles.button}
              title="Toggle labels"
            >
              {showLabels ? "Hide Labels" : "Show Labels"}
            </button>
            <button
              onClick={onReset}
              className={`${styles.button} ${styles.danger}`}
              title="Scatter the pieces and start over"
            >
              Reset
            </button>

            <div className={styles.menuContainer}>
              <button
                onClick={() => setShowMenu((v) => !v)}
                className={styles.button}
                aria-expanded={showMenu}
              >
                Sections ▾
              </button>
              {showMenu && (
                <div className={styles.menuDropdown}>
                  {Object.values(SECTIONS).map((s) => (
                    <MenuItem
                      key={s.sectionId}
                      label={s.label}
                      done={completedSections.has(s.sectionId)}
                      onClick={() => {
                        onNavigate(s.sectionId);
                        setShowMenu(false);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            onClick={onShowInstructions}
            className={styles.button}
            data-tour="instructions"
          >
            Instructions
          </button>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <div
          className={`${styles.bottomBarFill} ${pct === 100 ? styles.complete : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className={styles.tooltip}>
        {isZoomedOut
          ? "Click a section to zoom in"
          : mode === "noninteractive"
            ? "Click tiles to explore"
            : "Drag pieces to solve · Click tiles to explore"}
      </div>
    </>
  );
}

function MenuItem({ label, onClick, done }) {
  return (
    <button
      onClick={onClick}
      className={`${styles.menuItem} ${done ? styles.done : ""}`}
    >
      {done && <span>✓</span>}
      {label}
    </button>
  );
}
