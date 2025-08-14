import React from 'react';

const Controls: React.FC<{ onStart: () => void; onReset: () => void }> = ({ onStart, onReset }) => {
    return (
        <div className="controls">
            <button onClick={onStart}>Démarrer le jeu</button>
            <button onClick={onReset}>Réinitialiser le jeu</button>
        </div>
    );
};

export default Controls;