import React from "react";
import { motion } from "framer-motion";
import Card from "./Card";
import "./Board.css";
import type { Card as CardModel } from "../game/types";

type BoardProps = {
  playerCards?: CardModel[];
  onCardClick?: (index: number) => void;
};

const Board: React.FC<BoardProps> = ({
  playerCards = [],
  onCardClick = () => {},
}) => {
  return (
    <div className="board-shell">
      {playerCards.length === 0 ? (
        <div className="board-empty">Plateau en préparation...</div>
      ) : (
        <motion.div className="board-grid" layout>
          {playerCards.map((card, index) => (
            <motion.div className="card-slot" key={card.id} layout>
              <Card
                card={card}
                onClick={() => onCardClick(index)}
                layoutId={card.id}
              />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default Board;
