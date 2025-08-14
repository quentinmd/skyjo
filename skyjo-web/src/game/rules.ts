import type { Card } from './types'

export const MAX_SCORE = 100
export const INITIAL_CARDS = 12
export const MAX_PLAYERS = 4
export const WINNING_SCORE = 50

export const ACTIONS = {
  DRAW: 'draw',
  SWAP: 'swap',
  DISCARD: 'discard',
} as const

export const getWinningCondition = (scores: number[]): boolean =>
  scores.some((s) => s >= WINNING_SCORE)

export const isValidAction = (action: string): boolean =>
  Object.values(ACTIONS).includes(action as any)

export function initializeDeck(): Card[] {
  // Répartition proche de Skyjo
  const counts = new Map<number, number>([
    [-2, 5], [-1, 10], [0, 15], [1, 15], [2, 15], [3, 15], [4, 15], [5, 15],
    [6, 12], [7, 12], [8, 12], [9, 10], [10, 10], [11, 10], [12, 10],
  ])
  const deck: Card[] = []
  let uid = 0
  counts.forEach((n, v) => {
    for (let i = 0; i < n; i++) deck.push({ id: `c${uid++}`, value: v, isRevealed: false })
  })
  return deck
}

export function shuffleDeck(deck: Card[]): Card[] {
  const a = deck.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}