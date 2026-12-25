import React, { useState, useCallback, useRef, useEffect } from "react";
import PuzzleBoard from "./components/PuzzleBoard.jsx";
import HUD from "./components/HUD.jsx";
import SectionComplete from "./components/SectionComplete.jsx";
import { usePuzzleEngine } from "./hooks/usePuzzleEngine.js";
import { useViewport } from "./hooks/useViewport.js";
import { SECTIONS, SECTION_TEMPLATES } from "./data/puzzleData.js";
import { getSectionLayout } from "./puzzle/puzzleLayout.js";
import "./styles/App.module.css";
import DetailOverlay from "./components/overlays/DetailOverlay.jsx";
import Instructions from "./components/overlays/Instructions.jsx";
import OverlayManager from "./components/OverlayManager.jsx";

export default function App() {
  const {
    pieces,
    dragging,
    startDrag,
    moveDrag,
    endDrag,
    resetPuzzle,
    completedSections,
    totalCompletion,
    justSnapped,
    mode,
    switchToInteractive,
    switchToNonInteractive,
  } = usePuzzleEngine();

  const viewport = useViewport();
  const [overlay, setOverlay] = useState(null);
  const [achievement, setAchievement] = useState(null);
  const [showLabels, setShowLabels] = useState(true);
  const [showInstructions, setShowInstructions] = useState(true);

  const prevCompleted = useRef(new Set());

  // Track newly completed sections to show achievement
  useEffect(() => {
    const layout = getSectionLayout();

    for (const layoutId of completedSections) {
      const wasCompleted = prevCompleted.current.has(layoutId);

      if (!wasCompleted) {
        const slot = layout[layoutId];
        const section = slot
          ? (SECTIONS[slot.sectionId] ?? SECTION_TEMPLATES[slot.sectionId])
          : null;

        // View mode assembles the puzzle itself, so that isn't an achievement
        if (section && mode === "interactive") {
          setAchievement({
            id: layoutId,
            label: section.label,
          });
        }
      }
    }

    prevCompleted.current = new Set(completedSections);
  }, [completedSections, mode]);

  const handlePieceClick = useCallback(
    (piece) => {
      // NAVIGATION FIRST
      if (piece.linksTo) {
        const layout = getSectionLayout();
        if (layout[piece.linksTo]) {
          viewport.navigateTo(piece.linksTo);
          return;
        }
      }

      // COMING SOON
      if (piece.status === "coming_soon") {
        setOverlay({
          type: "COMING_SOON",
          data: piece,
        });
        return;
      }

      // READY → DETAIL
      if (piece.status === "ready" && piece.detailsId) {
        setOverlay({
          type: "DETAIL",
          data: {
            detailsId: piece.detailsId,
            section: SECTIONS[piece.sectionId],
          },
        });
      }
    },
    [viewport],
  );

  const closeInstructions = useCallback(() => setShowInstructions(false), []);

  // The tour points at labelled pieces on the home section, so start there
  const openInstructions = () => {
    viewport.navigateTo("home");
    setShowLabels(true);
    setShowInstructions(true);
  };

  return (
    <div className="app-container">
      {/* React 18 only passes `inert` through as a string */}
      <div inert={showInstructions ? "" : undefined}>
        <PuzzleBoard
          pieces={pieces}
          showLabels={showLabels}
          dragging={dragging}
          startDrag={startDrag}
          moveDrag={moveDrag}
          endDrag={endDrag}
          viewport={viewport}
          onPieceClick={handlePieceClick}
          completedSections={completedSections}
          mode={mode}
        />
        <HUD
          currentSection={viewport.currentSection}
          isZoomedOut={viewport.isZoomedOut}
          onZoomOut={viewport.zoomOut}
          onNavigate={viewport.navigateTo}
          totalCompletion={totalCompletion}
          completedSections={completedSections}
          onReset={resetPuzzle}
          showLabels={showLabels}
          setShowLabels={setShowLabels}
          mode={mode}
          onSwitchToInteractive={switchToInteractive}
          onSwitchToNonInteractive={switchToNonInteractive}
          onShowInstructions={openInstructions}
        />
      </div>
      {showInstructions && <Instructions onClose={closeInstructions} />}
      <OverlayManager overlay={overlay} setOverlay={setOverlay} />
      {achievement && (
        <SectionComplete
          key={achievement.id}
          sectionLabel={achievement.label}
          onDone={() => setAchievement(null)}
        />
      )}
    </div>
  );
}
