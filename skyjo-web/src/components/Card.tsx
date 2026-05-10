import React, { forwardRef } from "react";
import { motion } from "framer-motion";
import type { Card as CardModel } from "../game/types";

type Props = {
  card: CardModel;
  onClick?: () => void;
  layoutId?: string;
};

const Card = forwardRef<HTMLDivElement, Props>(function Card(
  { card, onClick, layoutId },
  ref,
) {
  const isInteractive = Boolean(onClick) && !card.removed;
  const displayValue = card.removed
    ? ""
    : card.isRevealed
      ? card.value > 0
        ? `+${card.value}`
        : `${card.value}`
      : "?";

  const stateClass = card.removed
    ? "game-card--removed"
    : card.isRevealed
      ? "game-card--revealed"
      : "game-card--hidden";

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isInteractive) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick?.();
    }
  };

  return (
    <motion.div
      ref={ref}
      layout
      layoutId={layoutId ?? card.id}
      initial={{ opacity: 0, scale: 0.94, y: 6 }}
      animate={{ opacity: card.removed ? 0.18 : 1, scale: 1, y: 0 }}
      whileHover={isInteractive ? { scale: 1.03, y: -2 } : undefined}
      whileTap={isInteractive ? { scale: 0.98 } : undefined}
      transition={{ type: "spring", stiffness: 520, damping: 32, mass: 0.55 }}
      className={`game-card ${stateClass}`}
      onClick={isInteractive ? onClick : undefined}
      onKeyDown={handleKeyDown}
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : -1}
      aria-label={
        card.removed
          ? "Carte retirée"
          : card.isRevealed
            ? `Carte ${displayValue}`
            : "Carte cachée"
      }
    >
      <span className="game-card__value">{displayValue}</span>
    </motion.div>
  );
});

export default Card;
