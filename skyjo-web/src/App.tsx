import React, { useRef, useState } from 'react'
import { LayoutGroup, AnimatePresence, motion } from 'framer-motion'
import Board from './components/Board'
import Card from './components/Card'
import type { Card as CardModel } from './game/types'
import { initializeGame } from './game/engine'
import './styles/app.css'

type View = {
  currentPlayerIndex: number
  deckCount: number
  topDiscard: CardModel | null
  drawnCard: CardModel | null
  drawnFrom: 'deck' | 'discard' | null
  players: { id: number; name: string; score: number }[]
  round: number
  roundPending: boolean
  endingPlayerIndex: number | null
  finalTurnsLeft: number
  gameOver: boolean
  winnerId: number | null
  lastRound: { scores: number[] } | null
  awaitingNextRound: boolean
  liveScores: number[]
}

export default function App() {
  const engineRef = useRef(initializeGame(2))
  const [p0, setP0] = useState<CardModel[]>([])
  const [p1, setP1] = useState<CardModel[]>([])
  const [view, setView] = useState<View | null>(null)
  const [revealMode, setRevealMode] = useState(false)

  const sync = () => {
    setP0([...engineRef.current.getPlayerCards(0)])
    setP1([...engineRef.current.getPlayerCards(1)])
    setView(engineRef.current.getView() as View)
  }

  const start = () => {
    setRevealMode(false)
    engineRef.current.reset(2)
    engineRef.current.startGame()
    sync()
  }

  const nextRound = () => {
    setRevealMode(false)
    engineRef.current.startNextRound()
    sync()
  }

  const drawDeck = () => {
    setRevealMode(false)
    engineRef.current.actionDrawFromDeck()
    sync()
  }

  const drawDiscard = () => {
    setRevealMode(false)
    engineRef.current.actionDrawFromDiscard()
    sync()
  }

  const onCardClick = (playerIndex: number, slotIndex: number) => {
    if (!view || view.gameOver || view.awaitingNextRound) return
    if (playerIndex !== view.currentPlayerIndex) return

    if (revealMode) {
      engineRef.current.actionDiscardDrawnAndReveal(slotIndex)
      setRevealMode(false)
      sync()
      return
    }
    if (view.drawnCard) {
      engineRef.current.actionKeepAndSwap(slotIndex)
      setRevealMode(false)
      sync()
    }
  }

  const canDiscardAndReveal =
    !!view && view.drawnFrom === 'deck' && !!view.drawnCard && !view.gameOver && !view.awaitingNextRound
  const disabledAll = !view || view.gameOver || view.awaitingNextRound

  return (
    <div style={{ padding: 16 }}>
      <h1>Skyjo Game</h1>
      <div style={{ marginBottom: 12 }}>
        <button onClick={start}>Démarrer / Recommencer</button>
        {view?.gameOver && (
          <span style={{ marginLeft: 12, color: '#b91c1c', fontWeight: 600 }}>
            Partie terminée — Gagnant: {view.players[view.winnerId ?? 0]?.name}
          </span>
        )}
      </div>

      <LayoutGroup id="skyjo-shared-layout">
        <div className="layout">
          {/* Joueur 1 à gauche */}
          <div className="column-left">
            <h3>
              {view
                ? `${view.players[0].name} — ${view.players[0].score} pts (rév. ${view.liveScores[0]} pts)`
                : 'Joueur 1'}
            </h3>
            <Board playerCards={p0} onCardClick={(i) => onCardClick(0, i)} />
          </div>

          {/* Centre: pioche / défausse / main */}
          <div className="column-center">
            <div className="panel">
              {!view?.awaitingNextRound && !view?.gameOver && (
                <div style={{ marginBottom: 8 }}>
                  Manche {view?.round ?? 1} — Joueur courant:{' '}
                  {view ? view.players[view.currentPlayerIndex].name : '-'}
                </div>
              )}

              {view?.roundPending && (
                <div style={{ marginBottom: 8, color: '#2563eb' }}>
                  Fin de manche: tours restants pour les autres joueurs: {view.finalTurnsLeft}
                </div>
              )}

              {view?.awaitingNextRound && !view?.gameOver && (
                <div style={{ marginBottom: 12 }}>
                  Manche terminée — vous pouvez revoir les plateaux.
                  <button onClick={nextRound} style={{ marginLeft: 8 }}>Manche suivante</button>
                </div>
              )}

              {view?.lastRound && (
                <div style={{ marginBottom: 8, color: '#10b981' }}>
                  Dernière manche:{' '}
                  {view.lastRound.scores.map((s, i) => `${view.players[i].name} ${s} pts`).join(' — ')}
                </div>
              )}

              <div className="stacks">
                <div className="stack">
                  <div className="stack-title">Pioche ({view?.deckCount ?? 0})</div>
                  <button onClick={drawDeck} disabled={disabledAll || !!view?.drawnCard || revealMode}>
                    Piocher
                  </button>
                </div>

                <div className="stack">
                  <div className="stack-title">Défausse</div>
                  <div className="card-box">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {view?.topDiscard ? (
                        <Card
                          key={view.topDiscard.id}
                          card={view.topDiscard}
                          layoutId={view.topDiscard.id}
                        />
                      ) : (
                        // pas de layout -> ne déclenche pas de reflow
                        <div key="discard-placeholder" className="placeholder" />
                      )}
                    </AnimatePresence>
                  </div>
                  <button
                    onClick={drawDiscard}
                    disabled={disabledAll || !!view?.drawnCard || !view?.topDiscard || revealMode}
                  >
                    Prendre
                  </button>
                </div>
              </div>

              <div className="hand">
                <div className="stack-title">Carte en main</div>
                <div className="card-box">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {view?.drawnCard ? (
                      <Card
                        key={view.drawnCard.id}
                        card={view.drawnCard}
                        layoutId={view.drawnCard.id}
                      />
                    ) : (
                      // pas de layout ici non plus
                      <div key="hand-placeholder" className="placeholder" />
                    )}
                  </AnimatePresence>
                </div>
                <button
                  onClick={() => setRevealMode(true)}
                  disabled={!canDiscardAndReveal}
                  title="Défausser la carte piochée (pioche) puis cliquez une de vos cartes"
                >
                  Défausser puis révéler (clic)
                </button>
                {revealMode && !view?.gameOver && !view?.awaitingNextRound && (
                  <div className="hint">Mode révélation actif: cliquez une de vos cartes à révéler</div>
                )}
              </div>

              {view?.gameOver && (
                <div style={{ marginTop: 12 }}>
                  Fin de partie — cliquez “Démarrer / Recommencer” pour une nouvelle partie.
                </div>
              )}
            </div>
          </div>

          {/* Joueur 2 à droite */}
          <div className="column-right">
            <h3>
              {view
                ? `${view.players[1].name} — ${view.players[1].score} pts (rév. ${view.liveScores[1]} pts)`
                : 'Joueur 2'}
            </h3>
            <Board playerCards={p1} onCardClick={(i) => onCardClick(1, i)} />
          </div>
        </div>
      </LayoutGroup>
    </div>
  )
}