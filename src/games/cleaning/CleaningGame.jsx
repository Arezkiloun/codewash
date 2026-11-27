import React, { useState } from 'react';
import ParentalVerificationModal from '../../ui/common/ParentalVerificationModal';
import { ChallengeBox, ChallengeWord } from '../ChallengeBox';
import { useT } from '../../i18n';

// Cleaning: a real chore, confirmed by a parent before it counts
const CleaningGame = ({ challenge, onAnswer }) => {
    const { t } = useT();
    const [isAskingParent, setIsAskingParent] = useState(false);

    const handleVerified = () => {
        setIsAskingParent(false);
        onAnswer(challenge?.answer);
    };

    return (
        <>
            <ChallengeBox>
                <ChallengeWord challenge={{ question: t('cleaning.question') }} />
            </ChallengeBox>
            <button
                onClick={() => setIsAskingParent(true)}
                className="w-full bg-green-600 hover:bg-green-500 text-white text-3xl font-bold py-4 rounded shadow-[0_4px_0_#166534] active:shadow-none active:translate-y-[4px] transition-all"
            >
                {t('cleaning.complete')}
            </button>
            <ParentalVerificationModal
                isOpen={isAskingParent}
                onClose={() => setIsAskingParent(false)}
                onVerified={handleVerified}
            />
        </>
    );
};

export default CleaningGame;
