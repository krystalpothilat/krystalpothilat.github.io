import React, {
  useCallback,
  useMemo,
  useState,
  useEffect,
  useRef,
} from "react";
import { PIECE_SIZE, PUZZLE_COLS, PUZZLE_ROWS } from "../data/puzzleData.js";
import {
  getPieceSideStrokePath,
  isImportantType,
} from "../puzzle/puzzleUtils.js";

import styles from "../styles/PuzzlePiece.module.css";

// What a labelled piece does, which decides its colour (see PuzzlePiece.module.css)
function getKind(type) {
  if (type === "nav") return "nav";
  if (type === "me") return "me";
  if (type === "project" || type === "job" || type === "extracurricular") {
    return "entry";
  }
  return "header";
}

const LONG_LABEL = 14;
const EXTRA_LONG_LABEL = 20;

function getLabelSizeClass(type, label) {
  if (type === "me") return ""; // sized by its own rule
  if (label.length > EXTRA_LONG_LABEL) return styles.labelExtraLong;
  if (label.length > LONG_LABEL) return styles.labelLong;
  return "";
}

function getPieceRotation(id) {
  const hash = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return ((hash % 9) - 4) * 1.4;
}

export default function PuzzlePiece({
  piece,
  currentSection,
  setFocusedPieceId,
  focusedPieceId,
  isZoomedOut,
  showLabels,
  isDragging,
  onMouseDown,
  onTouchStart,
  onPieceClick,
  imageUrl,
  ownedSides = { top: true, right: true, bottom: true, left: true },
  mode = "interactive",
}) {
  const S = PIECE_SIZE;
  const PAD = Math.round(S * 0.25);
  const { id, x, y, locked, connected, type, label, sublabel, clipPath } =
    piece;

  const bgX = -piece.puzzleCol * S;
  const bgY = -piece.puzzleRow * S;

  const isInActiveSection = piece.layoutId === currentSection;
  const isInactive = !isInActiveSection;

  const isImportant = isImportantType(type);
  const isMovable = !locked && !connected;
  const isSnapped = connected && !locked;
  const [snapLocked, setSnapLocked] = useState(false);
  const isLabelled = showLabels && isImportant;
  const isClickable =
    isLabelled &&
    (isInActiveSection || isZoomedOut) &&
    Boolean(piece.linksTo || piece.status);
  const rotation = useMemo(
    () => (isMovable ? getPieceRotation(id) : 0),
    [id, isMovable],
  );

  const IMG_W = PUZZLE_COLS * S;
  const IMG_H = PUZZLE_ROWS * S;

  const startPosRef = useRef({ x: 0, y: 0 });
  const movedRef = useRef(false);

  const baseIndex = piece.puzzleRow * PUZZLE_COLS + piece.puzzleCol;
  const isAnimatingSnap = connected && !locked && !snapLocked;

  const isFocused = focusedPieceId === id;
  const isMe = type === "me";
  // Pieces the instructions can point at
  const tourTarget = isMe
    ? "me"
    : isMovable && isInActiveSection && !isImportant
      ? "loose"
      : undefined;
  const isLockedMe = isMe && locked;

  const zIndex = isDragging
    ? 9999
    : isLockedMe
      ? 9500
      : isFocused
        ? 9000
        : isAnimatingSnap
          ? 800
          : isMovable
            ? 500 + baseIndex
            : isImportant
              ? 100 + baseIndex
              : snapLocked
                ? 10
                : 1;

  // Shadow hierarchy
  // 1. Strong shadow only while dragging (lifted piece)
  // 2. No shadow when snapped (flush with board)
  // 3. Subtle shadow for movable idle pieces (light lift, not floating)
  const dropShadow = isDragging
    ? "drop-shadow(3px 5px 0px rgba(74,55,40,0.85)) drop-shadow(0 8px 20px rgba(74,55,40,0.35))"
    : isSnapped
      ? "none"
      : isMovable
        ? "drop-shadow(0 1px 2px rgba(74,55,40,0.15))"
        : "none";

  const left = locked || connected ? Math.round(x) : x;
  const top = locked || connected ? Math.round(y) : y;

  const handleMouseDown = useCallback(
    (e) => {
      movedRef.current = false;
      if (isInactive || mode === "noninteractive") return;
      e.preventDefault();

      startPosRef.current = { x: e.clientX, y: e.clientY };

      const onMove = (ev) => {
        const dx = ev.clientX - startPosRef.current.x;
        const dy = ev.clientY - startPosRef.current.y;

        if (Math.hypot(dx, dy) > 5) {
          movedRef.current = true;
        }
      };

      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);

      onMouseDown(id, e.clientX, e.clientY);
    },
    [id, onMouseDown, mode, isInactive],
  );

  const handleTouchStart = useCallback(
    (e) => {
      if (!isMovable || isInactive || mode === "noninteractive") return;
      onTouchStart(id, e.touches[0].clientX, e.touches[0].clientY);
    },
    [isMovable, id, onTouchStart, mode, isInactive],
  );

  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();

      if (isDragging || movedRef.current || !showLabels) return;

      setFocusedPieceId?.(id);

      if (!onPieceClick) return;

      onPieceClick(piece);
    },
    [piece, onPieceClick, isDragging, id, setFocusedPieceId, showLabels],
  );

  const handleKeyDown = (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onPieceClick?.(piece);
  };

  useEffect(() => {
    if (isSnapped) {
      const t = setTimeout(() => {
        setSnapLocked(true);
      }, 250); // match your snap animation duration

      return () => clearTimeout(t);
    } else {
      setSnapLocked(false);
    }
  }, [isSnapped]);
  return (
    <div
      className={`${styles.piece} ${isClickable ? styles.clickable : ""}`}
      data-kind={getKind(type)}
      data-tour={tourTarget}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable && !isZoomedOut ? 0 : undefined}
      onKeyDown={isClickable ? handleKeyDown : undefined}
      style={{
        position: "absolute",
        left,
        top,
        width: S,
        height: S,
        overflow: "visible",
        zIndex,
        opacity: isZoomedOut ? 1 : isInactive ? 0.6 : 1,
        cursor: isClickable
          ? "pointer"
          : isMovable && mode === "interactive"
            ? "grab"
            : "default",
        transform: isMovable
          ? `rotate(${isDragging ? 0 : rotation}deg) scale(${isDragging ? 1.05 : 1})`
          : "none",
        transformOrigin: `${S / 2}px ${S / 2}px`,
        transition: isDragging
          ? "transform 0.08s ease"
          : isSnapped
            ? "left 0.5s cubic-bezier(0.34,1.56,0.64,1), top 0.5s cubic-bezier(0.34,1.56,0.64,1), transform 0.3s ease"
            : "filter 0.8s ease",
        filter: isZoomedOut
          ? "none"
          : isInactive
            ? "sepia(0.3) saturate(0.5) brightness(1.03)"
            : dropShadow,
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onClick={handleClick}
    >
      <div className={styles.face}>
        <svg
          width={S + PAD * 2}
          height={S + PAD * 2}
          style={{
            position: "absolute",
            left: -PAD,
            top: -PAD,
            overflow: "visible",
            pointerEvents: "none",
          }}
          viewBox={`${-PAD} ${-PAD} ${S + PAD * 2} ${S + PAD * 2}`}
        >
          <defs>
            <clipPath id={`clip_${id}`}>
              <path d={clipPath} />
            </clipPath>
          </defs>

          <image
            href={imageUrl}
            x={bgX}
            y={bgY}
            width={IMG_W}
            height={IMG_H}
            clipPath={`url(#clip_${id})`}
            preserveAspectRatio="none"
          />

          {isLabelled && (
            <path
              d={clipPath}
              clipPath={`url(#clip_${id})`}
              className={styles.rim}
            />
          )}

          {/* Render only the sides this piece owns based on neighbor state.
            Floating + important pieces always get all 4.
            Connected normal pieces: top+left by default, bottom+right only
            when the neighbor on that side is absent or at puzzle border. */}
          {["top", "right", "bottom", "left"].map((side) =>
            ownedSides[side] ? (
              <path
                key={side}
                d={getPieceSideStrokePath(S, piece.edges, side)}
                className={styles.edge}
                strokeOpacity={isMovable || isLabelled ? 0.85 : 0.35}
                strokeWidth={isMovable || isLabelled ? 3 : 1.5}
              />
            ) : null,
          )}
        </svg>

        {/* Too small to read in the full-puzzle view, where sections are tagged */}
        {isLabelled && !isZoomedOut && label && (
          <div className={styles.labelContainer}>
            <div className={styles.labelTag}>
              <span
                className={`${styles.labelText} ${getLabelSizeClass(type, label)}`}
              >
                {label}
              </span>
              {sublabel && (
                <span className={styles.sublabelText}>{sublabel}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
