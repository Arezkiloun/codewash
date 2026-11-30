import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import BugReportModal from '../../../src/ui/modals/BugReportModal';
import { sendReport } from '../../../src/features/bug-report/sendReport';

vi.mock('../../../src/features/bug-report/sendReport', () => ({ sendReport: vi.fn() }));

const writeAndSend = (text = 'The hero is stuck') => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
    fireEvent.click(screen.getByRole('button'));
};

describe('BugReportModal', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_BUG_REPORT_URL', 'https://example.test/hook');
        URL.createObjectURL = vi.fn(() => 'blob:report');
        URL.revokeObjectURL = vi.fn();
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
        sendReport.mockReset();
    });

    it('renders nothing when closed', () => {
        const { container } = render(<BugReportModal isOpen={false} onClose={() => {}} />);
        expect(container).toBeEmptyDOMElement();
    });

    it('does not send an empty report', () => {
        render(<BugReportModal isOpen onClose={() => {}} />);
        expect(screen.getByRole('button')).toBeDisabled();
        expect(sendReport).not.toHaveBeenCalled();
    });

    it('sends the report to the configured endpoint and clears the text', async () => {
        sendReport.mockResolvedValue({ ok: true });
        render(<BugReportModal isOpen onClose={() => {}} />);
        writeAndSend();
        await waitFor(() => expect(screen.getByText(/received|reçu/i)).toBeInTheDocument());
        expect(sendReport).toHaveBeenCalledWith(expect.any(Object), 'https://example.test/hook');
        expect(screen.getByRole('textbox')).toHaveValue('');
        expect(URL.createObjectURL).not.toHaveBeenCalled();
    });

    it('downloads the report and keeps the text when sending fails', async () => {
        sendReport.mockResolvedValue({ ok: false, reason: 'network' });
        render(<BugReportModal isOpen onClose={() => {}} />);
        writeAndSend();
        await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1));
        expect(screen.getByText(/manually|manuellement/i)).toBeInTheDocument();
        expect(screen.getByRole('textbox')).toHaveValue('The hero is stuck');
    });
});
