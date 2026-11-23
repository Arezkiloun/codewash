import { describe, expect, it } from 'vitest';
import { logger } from '../../infra/logger';
import { storage } from '../../infra/storage';
import { collectReport } from './collectReport';

describe('collectReport', () => {
    it('keeps the trimmed description, the logs and the save', () => {
        logger.error('boom');
        const report = collectReport({ description: '  le bouton ne répond pas  ', appVersion: '1.0.0' });
        expect(report.description).toBe('le bouton ne répond pas');
        expect(report.appVersion).toBe('1.0.0');
        expect(report.logs.at(-1)).toMatchObject({ level: 'error', message: 'boom' });
        expect(report.save).toEqual(storage.exportSave());
    });
});
