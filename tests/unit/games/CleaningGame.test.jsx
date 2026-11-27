import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CleaningGame from '@/games/cleaning/CleaningGame';

vi.mock('@/ui/common/ParentalVerificationModal', () => ({
    default: ({ isOpen, onVerified, onClose }) =>
        isOpen ? (
            <div>
                <button onClick={onVerified}>parent ok</button>
                <button onClick={onClose}>cancel</button>
            </div>
        ) : null,
}));

const challenge = { type: 'manual', question: 'Task Complete?', answer: 'yes' };

describe('CleaningGame', () => {
    it('counts the chore only once a parent confirms it', () => {
        const onAnswer = vi.fn();
        render(<CleaningGame challenge={challenge} onAnswer={onAnswer} />);
        expect(screen.getByText('Task Complete?')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Complete!' }));
        expect(onAnswer).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'parent ok' }));
        expect(onAnswer).toHaveBeenCalledWith('yes');
        expect(screen.queryByRole('button', { name: 'parent ok' })).toBeNull();
    });

    it('closes the parent check without counting the chore', () => {
        const onAnswer = vi.fn();
        render(<CleaningGame challenge={challenge} onAnswer={onAnswer} />);
        fireEvent.click(screen.getByRole('button', { name: 'Complete!' }));
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(onAnswer).not.toHaveBeenCalled();
        expect(screen.queryByRole('button', { name: 'cancel' })).toBeNull();
    });
});
