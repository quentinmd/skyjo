import React, { useRef, useState } from "react";
import { LayoutGroup, AnimatePresence, motion } from "framer-motion";
import Board from "./components/Board";
import Card from "./components/Card";
import type { Card as CardModel } from "./game/types";
import { initializeGame } from "./game/engine";
import "./styles/app.css";

type View = {
  currentPlayerIndex: number;
  deckCount: number;
  topDiscard: CardModel | null;
  drawnCard: CardModel | null;
  drawnFrom: "deck" | "discard" | null;
  players: { id: number; name: string; score: number }[];
  round: number;
  roundPending: boolean;
  endingPlayerIndex: number | null;
  finalTurnsLeft: number;
  gameOver: boolean;
  winnerId: number | null;
  lastRound: { scores: number[] } | null;
  awaitingNextRound: boolean;
  liveScores: number[];
};

type StatusTone = "neutral" | "accent" | "success" | "warning";

type StatusState = {
  context: string;
  title: string;
  message: string;
  tag: string;
  tone: StatusTone;
};

function formatSignedValue(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

function formatCardValue(card: CardModel | null | undefined): string {
  if (!card) return "—";
  return card.value > 0 ? `+${card.value}` : `${card.value}`;
}

function getStatusState(view: View | null, revealMode: boolean): StatusState {
  if (!view) {
    return {
      context: "Skyjo en ligne",
      title: "Prêt à démarrer",
      message:
        "Lancez une partie pour distribuer les cartes et ouvrir la première manche.",
      tag: "Nouvelle partie",
      tone: "neutral",
    };
  }

  if (view.gameOver) {
    const winnerName =
      view.winnerId !== null ? view.players[view.winnerId]?.name : null;
    return {
      context: "Résultat final",
      title: "Partie terminée",
      message: winnerName
        ? `${winnerName} remporte la partie. Vous pouvez relancer une nouvelle table à tout moment.`
        : "La partie est terminée. Vous pouvez relancer une nouvelle table à tout moment.",
      tag: "Victoire",
      tone: "success",
    };
  }

  if (view.awaitingNextRound) {
    return {
      context: "Entre-deux manches",
      title: "Manche clôturée",
      message:
        "Les cartes sont révélées. Lancez la manche suivante quand vous êtes prêt.",
      tag: "Pause",
      tone: "accent",
    };
  }

  if (view.roundPending) {
    return {
      context: "Compteur final",
      title: "Derniers tours",
      message: `Il reste ${view.finalTurnsLeft} tour${view.finalTurnsLeft > 1 ? "s" : ""} avant la fin de la manche.`,
      tag: "Compte à rebours",
      tone: "warning",
    };
  }

  if (revealMode) {
    return {
      context: "Action requise",
      title: "Révélation active",
      message:
        "Choisissez une carte de votre plateau pour la révéler après avoir défaussé la carte en main.",
      tag: "Défausse puis révélation",
      tone: "accent",
    };
  }

  if (view.drawnCard && view.drawnFrom === "deck") {
    return {
      context: "Carte en main",
      title: "Carte piochée",
      message:
        "Échangez cette carte avec une case de votre plateau ou défaussez-la pour révéler une autre carte.",
      tag: "Choix libre",
      tone: "accent",
    };
  }

  if (view.drawnCard && view.drawnFrom === "discard") {
    return {
      context: "Échange direct",
      title: "Carte prise en défausse",
      message:
        "Placez-la directement sur une case de votre plateau pour terminer votre tour.",
      tag: "À placer",
      tone: "accent",
    };
  }

  const currentPlayer = view.players[view.currentPlayerIndex];
  return {
    context: "Table de jeu",
    title: `Tour de ${currentPlayer?.name ?? "—"}`,
    message:
      "Piochez dans le deck ou prenez la défausse pour lancer votre décision.",
    tag: "Tour actif",
    tone: "neutral",
  };
}

export default function App() {
  const engineRef = useRef(initializeGame(2));
  const [p0, setP0] = useState<CardModel[]>([]);
  const [p1, setP1] = useState<CardModel[]>([]);
  const [view, setView] = useState<View | null>(null);
  const [revealMode, setRevealMode] = useState(false);

  const sync = () => {
    setP0([...engineRef.current.getPlayerCards(0)]);
    setP1([...engineRef.current.getPlayerCards(1)]);
    setView(engineRef.current.getView() as View);
  };

  const start = () => {
    setRevealMode(false);
    engineRef.current.reset(2);
    engineRef.current.startGame();
    sync();
  };

  const nextRound = () => {
    setRevealMode(false);
    engineRef.current.startNextRound();
    sync();
  };

  const drawDeck = () => {
    setRevealMode(false);
    engineRef.current.actionDrawFromDeck();
    sync();
  };

  const drawDiscard = () => {
    setRevealMode(false);
    engineRef.current.actionDrawFromDiscard();
    sync();
  };

  const onCardClick = (playerIndex: number, slotIndex: number) => {
    if (!view || view.gameOver || view.awaitingNextRound) return;
    if (playerIndex !== view.currentPlayerIndex) return;

    if (revealMode) {
      engineRef.current.actionDiscardDrawnAndReveal(slotIndex);
      setRevealMode(false);
      sync();
      return;
    }

    if (view.drawnCard) {
      engineRef.current.actionKeepAndSwap(slotIndex);
      setRevealMode(false);
      sync();
    }
  };

  const canDiscardAndReveal =
    !!view &&
    view.drawnFrom === "deck" &&
    !!view.drawnCard &&
    !view.gameOver &&
    !view.awaitingNextRound;
  const disabledAll = !view || view.gameOver || view.awaitingNextRound;
  const status = getStatusState(view, revealMode);
  const currentPlayerName = view
    ? (view.players[view.currentPlayerIndex]?.name ?? "—")
    : "—";
  const currentPlayer = view ? view.players[view.currentPlayerIndex] : null;
  const lastRoundSummary = view?.lastRound
    ? view.lastRound.scores
        .map(
          (score, index) =>
            `${view.players[index].name} ${formatSignedValue(score)} pts`,
        )
        .join(" · ")
    : null;
  const winnerName =
    view?.gameOver && view.winnerId !== null
      ? (view.players[view.winnerId]?.name ?? "—")
      : null;

  return (
    <div className="app-shell">
      <div className="scene-orb scene-orb--one" />
      <div className="scene-orb scene-orb--two" />

      <main className="app-frame">
        <motion.header
          className="app-header"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
        >
          <div className="hero-copy">
            <span className="eyebrow">Skyjo en ligne</span>
            <h1>Une table de jeu plus claire, plus rapide à lire</h1>
            <p>
              Suivez les tours, les scores et les cartes en main sans perdre le
              fil. L&apos;interface met en avant l&apos;état de la manche et les
              actions possibles.
            </p>
          </div>

          <div className="hero-actions">
            <button className="button button--primary" onClick={start}>
              Nouvelle partie
            </button>

            <div className="hero-stats" aria-label="Résumé de la partie">
              <div className="hero-stat">
                <span>Manche</span>
                <strong>{view?.round ?? 1}</strong>
              </div>
              <div className="hero-stat">
                <span>Tour</span>
                <strong>{currentPlayerName}</strong>
              </div>
            </div>
          </div>
        </motion.header>

        <section className="status-strip" aria-live="polite">
          <motion.article
            className="status-card status-card--main"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: "easeOut" }}
          >
            <div className="status-card__top">
              <div>
                <span className="section-kicker">{status.context}</span>
                <h2>{status.title}</h2>
              </div>
              <span className={`badge badge--${status.tone}`}>
                {status.tag}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={status.message}
                className={`status-copy status-copy--${status.tone}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                {status.message}
              </motion.p>
            </AnimatePresence>

            <div className="status-metrics">
              <div className="metric">
                <span>Joueur courant</span>
                <strong>{currentPlayer?.name ?? "—"}</strong>
              </div>
              <div className="metric">
                <span>Pioche</span>
                <strong>{view?.deckCount ?? 0}</strong>
              </div>
              <div className="metric">
                <span>Défausse</span>
                <strong>{formatCardValue(view?.topDiscard)}</strong>
              </div>
            </div>
          </motion.article>

          <motion.article
            className="status-card status-card--side"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
          >
            <span className="section-kicker">Déroulé du tour</span>
            <div className="turn-steps">
              <div
                className={`turn-step ${!view?.drawnCard ? "turn-step--active" : ""}`}
              >
                1. Piocher
              </div>
              <div
                className={`turn-step ${view?.drawnCard ? "turn-step--active" : ""}`}
              >
                2. Échanger ou révéler
              </div>
              <div
                className={`turn-step ${view?.roundPending || view?.awaitingNextRound ? "turn-step--active" : ""}`}
              >
                3. Clôture de manche
              </div>
            </div>

            <p className="status-helper">
              Les cartes non jouables restent visibles pour garder le rythme du
              tour sans masquer l&apos;information.
            </p>

            {lastRoundSummary && (
              <div className="round-summary">
                <span className="round-summary__label">Dernière manche</span>
                <strong>{lastRoundSummary}</strong>
              </div>
            )}
          </motion.article>
        </section>

        <LayoutGroup id="skyjo-shared-layout">
          <div className="layout">
            <motion.section
              className={`player-panel player-panel--left ${
                view?.currentPlayerIndex === 0 ? "player-panel--active" : ""
              } ${view?.gameOver || view?.awaitingNextRound ? "player-panel--idle" : ""}`}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
              layout
            >
              <div className="player-panel__header">
                <div>
                  <span className="section-kicker">Joueur 1</span>
                  <h2>{view ? view.players[0].name : "Joueur 1"}</h2>
                </div>
                <div className="score-card">
                  <span>Total</span>
                  <strong>{view ? view.players[0].score : "—"}</strong>
                  <small>
                    {view ? `Révélé ${view.liveScores[0]} pts` : "En attente"}
                  </small>
                </div>
              </div>

              <div
                className={`player-panel__flag ${view?.currentPlayerIndex === 0 ? "player-panel__flag--active" : ""}`}
              >
                {view?.currentPlayerIndex === 0
                  ? "À vous de jouer"
                  : "En attente"}
              </div>

              <Board playerCards={p0} onCardClick={(i) => onCardClick(0, i)} />
            </motion.section>

            <motion.section
              className="column-center"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2, ease: "easeOut" }}
              layout
            >
              <div className="panel action-panel">
                <div className="panel__header">
                  <div>
                    <span className="section-kicker">Actions</span>
                    <h2>Préparer le tour</h2>
                  </div>
                  {view?.gameOver ? (
                    <span className="badge badge--success">Terminé</span>
                  ) : view?.awaitingNextRound ? (
                    <span className="badge badge--accent">Pause</span>
                  ) : view?.roundPending ? (
                    <span className="badge badge--warning">
                      Compte à rebours
                    </span>
                  ) : (
                    <span className="badge badge--neutral">En cours</span>
                  )}
                </div>

                {view?.lastRound && (
                  <div className="round-summary round-summary--strong">
                    <span className="round-summary__label">
                      Bilan de manche
                    </span>
                    <strong>{lastRoundSummary}</strong>
                  </div>
                )}

                <div className="stacks">
                  <button
                    className="stack-card stack-card--button"
                    onClick={drawDeck}
                    disabled={disabledAll || !!view?.drawnCard || revealMode}
                  >
                    <span className="stack-card__label">Pioche</span>
                    <strong className="stack-card__value">
                      {view?.deckCount ?? 0}
                    </strong>
                    <span className="stack-card__helper">Tirer une carte</span>
                  </button>

                  <div className="stack-card stack-card--display">
                    <span className="stack-card__label">Défausse</span>
                    <div className="card-box">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {view?.topDiscard ? (
                          <Card
                            key={view.topDiscard.id}
                            card={view.topDiscard}
                            layoutId={view.topDiscard.id}
                          />
                        ) : (
                          <div
                            key="discard-placeholder"
                            className="placeholder placeholder--compact"
                          >
                            Vide
                          </div>
                        )}
                      </AnimatePresence>
                    </div>
                    <button
                      className="button button--secondary"
                      onClick={drawDiscard}
                      disabled={
                        disabledAll ||
                        !!view?.drawnCard ||
                        !view?.topDiscard ||
                        revealMode
                      }
                    >
                      Prendre la défausse
                    </button>
                  </div>
                </div>

                <div className="hand">
                  <div className="hand__header">
                    <span className="section-kicker">Carte en main</span>
                    <p className="hand__copy">
                      {view?.drawnCard
                        ? view.drawnFrom === "deck"
                          ? "Carte piochée: échangez-la ou défaussez-la pour révéler une carte."
                          : "Carte prise en défausse: placez-la sur une case de votre plateau."
                        : "Aucune carte pour le moment."}
                    </p>
                  </div>

                  <div className="hand__content">
                    <div className="card-box card-box--large">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {view?.drawnCard ? (
                          <Card
                            key={view.drawnCard.id}
                            card={view.drawnCard}
                            layoutId={view.drawnCard.id}
                          />
                        ) : (
                          <div
                            key="hand-placeholder"
                            className="placeholder placeholder--compact"
                          >
                            En main
                          </div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="hand__actions">
                      <button
                        className="button button--primary"
                        onClick={() => setRevealMode(true)}
                        disabled={!canDiscardAndReveal}
                        title="Défausser la carte piochée depuis la pioche puis choisir une carte à révéler"
                      >
                        Défausser puis révéler
                      </button>

                      {revealMode &&
                        !view?.gameOver &&
                        !view?.awaitingNextRound && (
                          <div className="hint hint--strong">
                            Mode révélation actif: cliquez une de vos cartes.
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                {view?.gameOver && (
                  <div className="endgame-card">
                    <strong>Fin de partie</strong>
                    <p>
                      {winnerName
                        ? `${winnerName} termine en tête. Relancez une nouvelle table pour rejouer.`
                        : "La partie est terminée. Relancez une nouvelle table pour rejouer."}
                    </p>
                  </div>
                )}
              </div>
            </motion.section>

            <motion.section
              className={`player-panel player-panel--right ${
                view?.currentPlayerIndex === 1 ? "player-panel--active" : ""
              } ${view?.gameOver || view?.awaitingNextRound ? "player-panel--idle" : ""}`}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.25, ease: "easeOut" }}
              layout
            >
              <div className="player-panel__header">
                <div>
                  <span className="section-kicker">Joueur 2</span>
                  <h2>{view ? view.players[1].name : "Joueur 2"}</h2>
                </div>
                <div className="score-card">
                  <span>Total</span>
                  <strong>{view ? view.players[1].score : "—"}</strong>
                  <small>
                    {view ? `Révélé ${view.liveScores[1]} pts` : "En attente"}
                  </small>
                </div>
              </div>

              <div
                className={`player-panel__flag ${view?.currentPlayerIndex === 1 ? "player-panel__flag--active" : ""}`}
              >
                {view?.currentPlayerIndex === 1
                  ? "À vous de jouer"
                  : "En attente"}
              </div>

              <Board playerCards={p1} onCardClick={(i) => onCardClick(1, i)} />
            </motion.section>
          </div>
        </LayoutGroup>
      </main>
    </div>
  );
}
