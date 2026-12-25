import { useLayoutEffect, useState } from "react";

const GAP = 18; // between the circled element and the card
const EDGE = 16; // between the card and the window edge
const BUTTON_PAD = 8;
const PIECE_TAB = 0.25; // piece tabs stick out past the piece's box
const VIEW_SETTLE_MS = 700; // the board may still be gliding into place

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function findTargetBox(target) {
  if (!target) return null;
  // Later pieces stack higher, so the last match is the most visible one
  const el = [...document.querySelectorAll(`[data-tour="${target}"]`)].pop();
  if (!el) return null;

  const rect = el.getBoundingClientRect();
  const pad = el.dataset.kind ? rect.width * PIECE_TAB : BUTTON_PAD;
  return {
    left: rect.left - pad,
    top: rect.top - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  };
}

// First side of the target with room for the card. In a tight window, the
// roomier side; with no target, the center of the screen.
function placeCard(box, width, height) {
  const maxLeft = window.innerWidth - width - EDGE;
  const maxTop = window.innerHeight - height - EDGE;
  if (!box) {
    return {
      left: (window.innerWidth - width) / 2,
      top: (window.innerHeight - height) / 2,
    };
  }

  const alignedLeft = clamp(
    box.left + box.width / 2 - width / 2,
    EDGE,
    maxLeft,
  );
  const alignedTop = clamp(box.top + box.height / 2 - height / 2, EDGE, maxTop);
  const isTargetOnLeft = box.left + box.width / 2 < window.innerWidth / 2;
  const roomierSide = {
    left: isTargetOnLeft ? maxLeft : EDGE,
    top: alignedTop,
  };
  const options = [
    { left: alignedLeft, top: box.top + box.height + GAP },
    { left: box.left + box.width + GAP, top: alignedTop },
    { left: box.left - width - GAP, top: alignedTop },
    { left: alignedLeft, top: box.top - height - GAP },
  ];
  return (
    options.find(
      ({ left, top }) =>
        left >= EDGE && left <= maxLeft && top >= EDGE && top <= maxTop,
    ) ?? roomierSide
  );
}

// Where to draw the ring and the card for the current step
export function useSpotlight(target, cardRef) {
  const [layout, setLayout] = useState({ box: null, card: null });

  useLayoutEffect(() => {
    const measure = () => {
      const box = findTargetBox(target);
      const { offsetWidth, offsetHeight } = cardRef.current;
      setLayout({ box, card: placeCard(box, offsetWidth, offsetHeight) });
    };

    measure();
    const settled = setTimeout(measure, VIEW_SETTLE_MS);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(settled);
      window.removeEventListener("resize", measure);
    };
  }, [target, cardRef]);

  return layout;
}
