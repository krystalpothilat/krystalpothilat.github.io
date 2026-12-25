import {
  SECTIONS,
  SECTION_TEMPLATES,
  PIECE_SIZE,
  NUM_SECTION_COLS,
  NUM_SECTION_ROWS,
  SECTION_COLS,
  SECTION_ROWS,
  PUZZLE_COLS,
  PUZZLE_ROWS,
} from "../data/puzzleData.js";

import {
  shuffle,
  getPieceClipPathFromEdges,
  generateSectionSlots,
  isImportantType,
} from "./puzzleUtils.js";
import { getSectionLayout, getOverrides } from "./puzzleLayout.js";

const SCATTER_ATTEMPTS = 40;

export function generateSectionLayout() {
  const layout = {};

  const slots = generateSectionSlots();

  const sections = shuffle(Object.values(SECTIONS));
  const availableSlots = shuffle([...slots]);

  // 1. place real sections
  sections.forEach((section, i) => {
    const slot = availableSlots.pop();

    layout[section.sectionId] = {
      layoutId: section.sectionId,
      sectionId: section.sectionId,
      col: slot.col,
      row: slot.row,
      minCol: slot.minCol,
      maxCol: slot.maxCol,
      minRow: slot.minRow,
      maxRow: slot.maxRow,
    };
  });

  // 2. fill remaining slots with puzzle zones
  availableSlots.forEach((slot, i) => {
    const id = `puzzleZone_${i}`;

    layout[id] = {
      layoutId: id,
      sectionId: "puzzleZone",
      col: slot.col,
      row: slot.row,
      minCol: slot.minCol,
      maxCol: slot.maxCol,
      minRow: slot.minRow,
      maxRow: slot.maxRow,
    };
  });

  return layout;
}

export function getSectionOverrides(layout) {
  const overrides = {};
  Object.values(layout).forEach((sectionSlot) => {
    const { layoutId, sectionId } = sectionSlot;

    const overrideMap = {};

    // Build all grid positions and shuffle them so pieces are randomly
    // distributed across the full section - not just row 0.
    const allPositions = [];
    for (let r = 0; r < SECTION_ROWS; r++) {
      for (let c = 0; c < SECTION_COLS; c++) {
        allPositions.push({ r, c });
      }
    }
    const positions = shuffle(allPositions);
    let index = 0;

    positions.forEach(({ r, c }) => {
      overrideMap[`${r},${c}`] = {
        r,
        c,
        locked: Math.random() > 0.2,
      };
    });

    const section =
      Object.values(SECTIONS).find((s) => s.sectionId === sectionId) ??
      SECTION_TEMPLATES[sectionId];

    const pieces = section?.pieces || [];

    const interiorPositions = positions.filter(
      ({ r, c }) =>
        r > 0 && r < SECTION_ROWS - 1 && c > 0 && c < SECTION_COLS - 1,
    );

    // Never put two labelled pieces side by side: each needs its full width
    // for text (see the outward side tabs in buildPuzzlePieces).
    const labelPositions = [];
    interiorPositions.forEach((pos) => {
      const touchesLabel = labelPositions.some(
        ({ r, c }) => r === pos.r && Math.abs(c - pos.c) === 1,
      );
      if (!touchesLabel) labelPositions.push(pos);
    });

    pieces.forEach((piece, i) => {
      const { r, c } = labelPositions[i];
      overrideMap[`${r},${c}`] = {
        ...overrideMap[`${r},${c}`],
        ...piece,
      };
    });
    overrides[layoutId] = overrideMap;
  });
  //   console.log(overrides);
  return overrides;
}

export function buildPuzzlePieces() {
  const pieces = [];
  const edgeMap = {}; // store edges of each piece

  const layout = getSectionLayout();
  const overrides = getOverrides(layout);

  Object.values(layout)
    .sort((a, b) => a.row - b.row || a.col - b.col)
    .forEach((sectionSlot) => {
      const {
        col: puzzleCol,
        row: puzzleRow,
        layoutId,
        sectionId,
      } = sectionSlot;

      const overrideMap = overrides[layoutId] || {};

      for (let r = 0; r < SECTION_ROWS; r++) {
        for (let c = 0; c < SECTION_COLS; c++) {
          const pc = puzzleCol + c;
          const pr = puzzleRow + r;
          const override = overrideMap[`${r},${c}`] || {};

          // Determine edges
          const isTopBorder = pr === 0;
          const isLeftBorder = pc === 0;
          const isRightBorder = pc === PUZZLE_COLS - 1;
          const isBottomBorder = pr === PUZZLE_ROWS - 1;

          // TOP (depends on above)
          const above = edgeMap[`${pc},${pr - 1}`];

          const topEdge = isTopBorder
            ? null
            : above?.bottom == null
              ? null
              : !above.bottom;

          // LEFT (depends on left)
          const leftEdge = isLeftBorder
            ? null
            : edgeMap[`${pc - 1},${pr}`]?.right == null
              ? null
              : !edgeMap[`${pc - 1},${pr}`].right;

          // RIGHT (only decided here)
          // Labelled pieces get outward tabs on both sides so no notch cuts
          // into their text.
          const rightNeighbor = overrideMap[`${r},${c + 1}`];
          const rightEdge = isRightBorder
            ? null
            : isImportantType(override.type)
              ? true
              : isImportantType(rightNeighbor?.type)
                ? false
                : Math.random() < 0.5;

          // BOTTOM (only decided here)
          const bottomEdge = isBottomBorder ? null : Math.random() < 0.5;

          edgeMap[`${pc},${pr}`] = {
            top: topEdge,
            left: leftEdge,
            right: rightEdge,
            bottom: bottomEdge,
          };

          const homeX = pc * PIECE_SIZE;
          const homeY = pr * PIECE_SIZE;
          const isLocked = override.locked ?? true;

          pieces.push({
            id: `piece_${pc}_${pr}`,
            puzzleCol: pc,
            puzzleRow: pr,
            layoutId,
            sectionId,
            homeX,
            homeY,
            x: homeX,
            y: homeY,
            locked: isLocked,
            connected: isLocked,
            type: override.type || "plain",
            label: override.label || null,
            sublabel: override.sublabel || null,
            status: override.status || null,
            linksTo: override.linksTo || null,
            detailsId: override.detailsId || null,
            clipPath: getPieceClipPathFromEdges(
              PIECE_SIZE,
              edgeMap[`${pc},${pr}`],
            ),
            edges: { ...edgeMap[`${pc},${pr}`] },
          });
        }
      }
    });

  return scatterLoosePieces(pieces, layout);
}

// Move every loose piece to a random spot near its home, inside its section.
// Labelled pieces are navigation, so loose pieces are kept off them.
function scatterLoosePieces(pieces, layout) {
  const labelSpots = pieces.filter((p) => p.locked && isImportantType(p.type));
  const scattered = new Map();

  const scatter = (piece) => {
    const slot = layout[piece.layoutId];
    const margin = PIECE_SIZE * 0.6;
    const maxOffset = PIECE_SIZE * 4;
    const jitter = (home, start, count) =>
      Math.min(
        (start + count - 1) * PIECE_SIZE - margin,
        Math.max(
          start * PIECE_SIZE + margin,
          home + (Math.random() - 0.5) * maxOffset,
        ),
      );

    // Take the first clear spot, or the clearest one found
    let best = null;
    for (let i = 0; i < SCATTER_ATTEMPTS; i++) {
      const x = jitter(piece.homeX, slot.col, SECTION_COLS);
      const y = jitter(piece.homeY, slot.row, SECTION_ROWS);
      const clearance = Math.min(
        ...labelSpots.map((s) =>
          Math.max(Math.abs(s.x - x), Math.abs(s.y - y)),
        ),
      );
      if (!best || clearance > best.clearance) best = { x, y, clearance };
      if (clearance >= PIECE_SIZE) break;
    }
    return { ...piece, x: best.x, y: best.y };
  };

  // Labelled pieces settle first so plain ones can avoid them
  const loose = pieces.filter((p) => !p.locked);
  const isLabelled = (p) => isImportantType(p.type);
  loose.filter(isLabelled).forEach((piece) => {
    const placed = scatter(piece);
    labelSpots.push(placed);
    scattered.set(piece.id, placed);
  });
  loose
    .filter((p) => !isLabelled(p))
    .forEach((piece) => scattered.set(piece.id, scatter(piece)));

  return pieces.map((p) => scattered.get(p.id) ?? p);
}

// Re-scatter an already-built board. `connected` is left alone so
// PuzzlePiece's snap transition animates the move.
export function shufflePiecePositions(pieces) {
  return scatterLoosePieces(pieces, getSectionLayout());
}

// Send every piece to homeX/homeY and mark all as locked.
// Call this when switching to non-interactive mode.
export function homePiecePositions(pieces) {
  return pieces.map((piece) => {
    if (piece.locked) return piece; // already home, don't touch
    return {
      ...piece,
      x: piece.homeX,
      y: piece.homeY,
      connected: true, // triggers the existing snap transition in PuzzlePiece
    };
  });
}
