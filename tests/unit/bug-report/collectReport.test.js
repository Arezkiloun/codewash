import { describe, expect, it, vi } from 'vitest';
import { collectReport } from '@/features/bug-report/collectReport';

vi.mock('@/infra/logger', () => ({ logger: { getEntries: () => ['entry'] } }));
vi.mock('@/infra/storage', () => ({ storage: { exportSave: () => ({ coins: 3 }) } }));

describe('collectReport', () => {
    it('builds the report from the description, logs and save', () => {
        expect(collectReport({ description: '  Le son ne marche pas  ', appVersion: '1.0' })).toEqual({
            description: 'Le son ne marche pas',
            appVersion: '1.0',
            logs: ['entry'],
            save: { coins: 3 },
        });
    });
});
