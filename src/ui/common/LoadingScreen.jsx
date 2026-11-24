import React from 'react';

const LoadingScreen = ({ progress }) => (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-stone-950">
        <h1 className="text-4xl font-bold text-slate-300 uppercase tracking-wider">Chargement</h1>
        <div className="w-72 h-6 bg-stone-800 border-4 border-stone-600 rounded-lg overflow-hidden">
            <div className="h-full bg-green-600 transition-all duration-200" style={{ width: `${progress}%` }} />
        </div>
        <p className="text-stone-400 text-xl">{progress} %</p>
    </div>
);

export default LoadingScreen;
