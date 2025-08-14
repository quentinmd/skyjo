import React from 'react'
import { motion } from 'framer-motion'
import type { Card as CardModel } from '../game/types'

type Props = {
  card: CardModel
  onClick?: () => void
  layoutId?: string // pour les animations de déplacement (shared layout)
}

export default function Card({ card, onClick, layoutId }: Props) {
  const style: React.CSSProperties = {
    width: 72, height: 108, borderRadius: 8, border: '1px solid #2e3440',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: card.removed ? 'default' : 'pointer', userSelect: 'none',
    background: card.removed ? 'transparent' : (card.isRevealed ? '#fff' : '#1e293b'),
    color: card.removed ? 'transparent' : (card.isRevealed ? '#111' : '#cbd5e1'),
    fontWeight: 700, fontSize: 24,
    boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
  }

  return (
    <motion.div
      layout
      layoutId={layoutId ?? card.id}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: card.removed ? 0.25 : 1, scale: 1 }}
      whileHover={!card.removed ? { scale: 1.03 } : undefined}
      whileTap={!card.removed ? { scale: 0.97 } : undefined}
      transition={{ type: 'spring', stiffness: 500, damping: 30, mass: 0.5 }}
      style={style}
      onClick={card.removed ? undefined : onClick}
    >
      {card.removed ? '' : (card.isRevealed ? card.value : '?')}
    </motion.div>
  )
}