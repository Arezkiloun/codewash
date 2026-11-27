import React, { useEffect, useState } from 'react';
import App from './App.jsx';
import LoadingScreen from '../ui/common/LoadingScreen.jsx';
import { preloadImages } from '../infra/preload.js';
import { CRITICAL_IMAGES } from '../data/criticalAssets.js';

const Root = () => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        let cancelled = false;
        preloadImages(CRITICAL_IMAGES, (value) => {
            if (!cancelled) setProgress(value);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    if (progress < 100) return <LoadingScreen progress={progress} />;
    return <App />;
};

export default Root;
