import React, { useState } from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES, useT } from '.';

// Main menu button that lists the languages of the game
const LanguageMenu = ({ style, onToggle = () => {} }) => {
    const { t, language, setLanguage } = useT();
    const [isOpen, setIsOpen] = useState(false);

    const toggle = () => {
        setIsOpen(!isOpen);
        onToggle();
    };

    const choose = (code) => {
        setLanguage(code);
        setIsOpen(false);
        onToggle();
    };

    return (
        <div className="absolute z-40" style={style}>
            <button
                onClick={toggle}
                aria-label={t('app.language')}
                title={t('app.language')}
                aria-expanded={isOpen}
                className="bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
            >
                <Languages size={48} className="text-sky-400" />
            </button>
            {isOpen && (
                <ul className="absolute mt-2 w-44 bg-stone-800 border-2 border-stone-600 rounded-lg overflow-hidden shadow-lg">
                    {LANGUAGES.map(({ code, name }) => (
                        <li key={code}>
                            <button
                                onClick={() => choose(code)}
                                aria-current={code === language}
                                className={`w-full text-left px-4 py-2 text-xl ${code === language ? 'bg-sky-700 text-white' : 'text-stone-200 hover:bg-stone-700'}`}
                            >
                                {name}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default LanguageMenu;
