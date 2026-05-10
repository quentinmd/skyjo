export type Card = {
  id: string
  value: number
  isRevealed: boolean
  removed?: boolean
}

export type Player = {
  id: number
  name: string
  cards: Card[] // 12 cartes, grille 3x4
  score: number
}

export type GameState = {
  players: Player[]
  currentPlayerIndex: number
  deck: Card[]
  discardPile: Card[]
  round: number
}