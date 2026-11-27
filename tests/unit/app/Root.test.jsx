import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Root from '../../../src/app/Root';

const preload = vi.hoisted(() => ({ onProgress: null }));

vi.mock('../../../src/infra/preload', () => ({
    preloadImages: (urls, onProgress) => {
        preload.onProgress = onProgress;
        onProgress(50);
        return Promise.resolve();
    },
}));

vi.mock('../../../src/app/App', () => ({
    default: () => 'App ouverte',
}));

describe('Root', () => {
    it('shows the loading screen until every critical image is loaded', () => {
        render(<Root />);
        expect(screen.getByText(/Loading|Chargement/)).toBeInTheDocument();
        expect(screen.queryByText('App ouverte')).not.toBeInTheDocument();

        act(() => preload.onProgress(100));

        expect(screen.getByText('App ouverte')).toBeInTheDocument();
    });
});
