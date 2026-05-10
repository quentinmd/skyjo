import type { Card, Player } from './types'
import { initializeDeck, shuffleDeck, MAX_SCORE } from './rules'

const ROWS = 3
const COLS = 4
const SLOTS = ROWS * COLS

export class GameEngine {
  private players: Player[]
  private deck: Card[]
  private discardPile: Card[]
  private currentPlayerIndex: number
  private drawnCard: Card | null
  private drawnFrom: 'deck' | 'discard' | null
  private round: number

  // Fin de manche / partie
  private endingPlayerIndex: number | null
  private finalTurnsLeft: number
  private roundPending: boolean
  private awaitingNextRound: boolean
  private nextRoundStarter: number | null
  private gameOver: boolean
  private winnerId: number | null
  private lastRound: { scores: number[] } | null

  constructor(playerCount: number) {
    this.players = this.initializePlayers(playerCount)
    this.deck = shuffleDeck(initializeDeck())
    this.discardPile = []
    this.currentPlayerIndex = 0
    this.drawnCard = null
    this.drawnFrom = null
    this.round = 1

    this.endingPlayerIndex = null
    this.finalTurnsLeft = 0
    this.roundPending = false
    this.awaitingNextRound = false
    this.nextRoundStarter = null
    this.gameOver = false
    this.winnerId = null
    this.lastRound = null
  }

  private initializePlayers(playerCount: number): Player[] {
    const players: Player[] = []
    for (let i = 0; i < playerCount; i++) {
      players.push({ id: i, name: `Joueur ${i + 1}`, cards: [], score: 0 })
    }
    return players
  }

  public startGame(): void {
    this.setupNewRound(true)
  }

  // Prépare une nouvelle manche
  private setupNewRound(keepScores: boolean) {
    const scores = keepScores ? this.players.map(p => p.score) : this.players.map(() => 0)
    this.players = this.players.map((p, i) => ({
      id: p.id,
      name: p.name,
      score: scores[i],
      cards: [],
    }))
    this.deck = shuffleDeck(initializeDeck())
    this.discardPile = []
    this.drawnCard = null
    this.drawnFrom = null
    this.endingPlayerIndex = null
    this.finalTurnsLeft = 0
    this.roundPending = false
    this.awaitingNextRound = false
    this.nextRoundStarter = null
    this.lastRound = null

    if (this.currentPlayerIndex >= this.players.length) this.currentPlayerIndex = 0

    this.dealInitialCards()
    this.revealTwoRandomCardsForEachPlayer()

    // 1ère carte en défausse
    const first = this.drawFromDeck()
    first.isRevealed = true
    this.discardPile.push(first)
  }

  private dealInitialCards(): void {
    for (let s = 0; s < SLOTS; s++) {
      this.players.forEach((p) => {
        const c = this.drawFromDeck()
        c.isRevealed = false
        p.cards.push(c)
      })
    }
  }

  private revealTwoRandomCardsForEachPlayer(): void {
    this.players.forEach((p) => {
      const idxs = new Set<number>()
      while (idxs.size < 2) idxs.add(Math.floor(Math.random() * p.cards.length))
      for (const i of idxs) p.cards[i].isRevealed = true
    })
  }

  private drawFromDeck(): Card {
    const c = this.deck.pop()
    if (!c) throw new Error('Deck vide')
    return c
  }

  // === Actions de tour ===
  public actionDrawFromDeck(): Card {
    this.ensurePlayable()
    if (this.drawnCard) throw new Error('Vous avez déjà une carte en main')
    const c = this.drawFromDeck()
    c.isRevealed = true
    this.drawnCard = c
    this.drawnFrom = 'deck'
    return c
  }

  public actionDrawFromDiscard(): Card {
    this.ensurePlayable()
    if (this.drawnCard) throw new Error('Vous avez déjà une carte en main')
    const top = this.discardPile.pop()
    if (!top) throw new Error('Défausse vide')
    this.drawnCard = top
    this.drawnFrom = 'discard'
    return top
  }

  // Garder la carte piochée et échanger avec un emplacement
  public actionKeepAndSwap(slotIndex: number): void {
    this.ensurePlayable()
    if (!this.drawnCard) throw new Error('Aucune carte en main')
    const p = this.players[this.currentPlayerIndex]
    const replaced = p.cards[slotIndex]
    if (!replaced) throw new Error('Emplacement invalide')

    p.cards[slotIndex] = this.drawnCard
    this.drawnCard = null

    replaced.isRevealed = true
    this.discardPile.push(replaced)

    this.checkAndRemoveCompletedColumns(p)
    this.maybeEnterFinalPhase(p)
    this.endTurn()
  }

  // Défausser la carte piochée (depuis la pioche) et révéler une de ses cartes
  public actionDiscardDrawnAndReveal(slotIndexToReveal: number): void {
    this.ensurePlayable()
    if (!this.drawnCard || this.drawnFrom !== 'deck')
      throw new Error('Action non valide')
    this.discardPile.push(this.drawnCard)
    this.drawnCard = null

    const p = this.players[this.currentPlayerIndex]
    const card = p.cards[slotIndexToReveal]
    if (!card) throw new Error('Emplacement invalide')
    card.isRevealed = true

    this.checkAndRemoveCompletedColumns(p)
    this.maybeEnterFinalPhase(p)
    this.endTurn()
  }

  private checkAndRemoveCompletedColumns(player: Player): void {
    for (let col = 0; col < COLS; col++) {
      const i0 = col
      const i1 = col + COLS
      const i2 = col + 2 * COLS
      const c0 = player.cards[i0]
      const c1 = player.cards[i1]
      const c2 = player.cards[i2]
      if (
        c0 && c1 && c2 &&
        c0.isRevealed && c1.isRevealed && c2.isRevealed &&
        !c0.removed && !c1.removed && !c2.removed &&
        c0.value === c1.value && c1.value === c2.value
      ) {
        c0.removed = c1.removed = c2.removed = true
      }
    }
  }

  private isBoardComplete(player: Player): boolean {
    return player.cards.every(c => c.removed || c.isRevealed)
  }

  private maybeEnterFinalPhase(player: Player) {
    if (!this.roundPending && this.endingPlayerIndex === null && this.isBoardComplete(player)) {
      this.roundPending = true
      this.endingPlayerIndex = this.currentPlayerIndex
      this.finalTurnsLeft = this.players.length - 1 // un dernier tour pour chaque autre joueur
    }
  }

  private endTurn(): void {
    const prev = this.currentPlayerIndex
    this.drawnCard = null
    this.drawnFrom = null

    if (this.roundPending) {
      if (prev !== this.endingPlayerIndex) this.finalTurnsLeft--
      if (this.finalTurnsLeft <= 0) {
        this.finishRound()
        return
      }
      let next = (prev + 1) % this.players.length
      if (next === this.endingPlayerIndex) next = (next + 1) % this.players.length
      this.currentPlayerIndex = next
    } else {
      this.currentPlayerIndex = (prev + 1) % this.players.length
    }
  }

  // Scores
  private scorePlayerTotal(p: Player): number {
    return p.cards.reduce((sum, c) => sum + (c.removed ? 0 : c.value), 0)
  }
  private scorePlayerLive(p: Player): number {
    return p.cards.reduce((sum, c) => sum + (c.removed || !c.isRevealed ? 0 : c.value), 0)
  }

  private revealAllRemainingCards(p: Player) {
    for (const c of p.cards) {
      if (!c.removed) c.isRevealed = true
    }
  }

  private finishRound(): void {
    // Révéler tout pour revoir les cartes à la fin
    this.players.forEach((p) => this.revealAllRemainingCards(p))

    // Comptage de la manche: somme de toutes les cartes (sans double)
    const roundScores = this.players.map(p => this.scorePlayerTotal(p))
    this.players.forEach((p, i) => { p.score += roundScores[i] })
    this.lastRound = { scores: roundScores }
    this.round += 1

    // Fin de partie seulement à la fin d'une manche si >= 100
    const reached = this.players.some(p => p.score >= MAX_SCORE)
    if (reached) {
      this.gameOver = true
      this.winnerId = this.players.reduce(
        (best, _p, i) => (this.players[i].score < this.players[best].score ? i : best),
        0
      )
      this.awaitingNextRound = false
      this.nextRoundStarter = null
      return
    }

    // Attente: bouton "Manche suivante"
    this.awaitingNextRound = true
    this.nextRoundStarter = this.endingPlayerIndex!
    this.currentPlayerIndex = this.endingPlayerIndex!
  }

  public startNextRound() {
    if (!this.awaitingNextRound || this.gameOver) return
    this.currentPlayerIndex = this.nextRoundStarter ?? 0
    this.setupNewRound(true)
  }

  private ensurePlayable() {
    if (this.gameOver) throw new Error('Partie terminée')
    if (this.awaitingNextRound) throw new Error('Manche terminée')
  }

  // === Sélecteurs UI ===
  public getPlayerCards(playerIndex: number): Card[] {
    return this.players[playerIndex]?.cards ?? []
  }

  public getView() {
    return {
      currentPlayerIndex: this.currentPlayerIndex,
      deckCount: this.deck.length,
      topDiscard: this.discardPile[this.discardPile.length - 1] ?? null,
      drawnCard: this.drawnCard,
      drawnFrom: this.drawnFrom as 'deck' | 'discard' | null,
      players: this.players.map((p) => ({ id: p.id, name: p.name, score: p.score })),
      round: this.round,
      roundPending: this.roundPending,
      endingPlayerIndex: this.endingPlayerIndex,
      finalTurnsLeft: this.finalTurnsLeft,
      gameOver: this.gameOver,
      winnerId: this.winnerId,
      lastRound: this.lastRound,
      awaitingNextRound: this.awaitingNextRound,
      liveScores: this.players.map(p => this.scorePlayerLive(p)),
    }
  }

  public reset(playerCount = this.players.length): void {
    this.players = this.initializePlayers(playerCount)
    this.currentPlayerIndex = 0
    this.round = 1
    this.gameOver = false
    this.winnerId = null
    this.awaitingNextRound = false
    this.nextRoundStarter = null
    this.setupNewRound(false)
  }
}

export function initializeGame(playerCount: number): GameEngine {
  return new GameEngine(playerCount)
}