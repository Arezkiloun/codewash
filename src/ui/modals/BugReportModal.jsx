import React, { useState } from 'react';
import { collectReport } from '../../features/bug-report/collectReport';
import { sendReport } from '../../features/bug-report/sendReport';
import { useT } from '../../i18n';

const downloadReport = (report) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bug-report-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
};

const BugReportModal = ({ isOpen, onClose }) => {
    const { t } = useT();
    const [description, setDescription] = useState('');
    const [status, setStatus] = useState('idle');

    if (!isOpen) return null;

    const messages = {
        sending: t('bug.sending'),
        sent: t('bug.sent'),
        downloaded: t('bug.downloaded'),
    };

    const handleSend = async () => {
        if (!description.trim() || status === 'sending') return;
        const endpoint = import.meta.env.VITE_BUG_REPORT_URL;
        const appVersion = import.meta.env.VITE_APP_VERSION ?? 'dev';
        setStatus('sending');
        const report = collectReport({ description, appVersion });
        const result = await sendReport(report, endpoint);
        if (result.ok) {
            setDescription('');
            setStatus('sent');
            return;
        }
        downloadReport(report);
        setStatus('downloaded');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
            <div className="relative bg-stone-900 border-4 border-stone-600 rounded-2xl p-8 max-w-md mx-4 shadow-2xl">
                <div className="flex flex-col items-center text-center">
                    <h2 className="text-3xl font-bold text-slate-300 uppercase tracking-wider mb-4">
                        {t('bug.title')}
                    </h2>
                    <p className="text-stone-400 text-xl mb-4">{t('bug.subtitle')}</p>
                    <textarea
                        className="w-full h-32 p-3 rounded-lg bg-stone-800 text-stone-200 border-2 border-stone-600"
                        placeholder={t('bug.placeholder')}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                    <p className="text-stone-500 text-sm mt-3">{t('bug.privacy')}</p>
                    <button
                        onClick={handleSend}
                        disabled={!description.trim() || status === 'sending'}
                        className="mt-4 bg-stone-800 text-white px-4 py-2 rounded-lg border-2 border-stone-600 hover:bg-stone-700 disabled:opacity-50"
                    >
                        {t('bug.send')}
                    </button>
                    {messages[status] && <p className="mt-3 text-stone-400">{messages[status]}</p>}
                </div>
            </div>
        </div>
    );
};

export default BugReportModal;
