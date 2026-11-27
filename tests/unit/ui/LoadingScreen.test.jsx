import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import LoadingScreen from '../../../src/ui/common/LoadingScreen';

describe('LoadingScreen', () => {
    it('shows the heading and the progress value', () => {
        render(<LoadingScreen progress={42} />);
        expect(screen.getByText(/Loading|Chargement/)).toBeInTheDocument();
        expect(screen.getByText(/42/)).toBeInTheDocument();
    });
});
