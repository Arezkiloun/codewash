import { beforeEach, describe, expect, it } from 'vitest';
import { STORAGE_KEYS, createStorage, storage } from '@/infra/storage';

const memoryBackend = () => {
    const data = new Map();
    return {
        data,
        getItem: (key) => (data.has(key) ? data.get(key) : null),
        setItem: (key, value) => data.set(key, value),
        removeItem: (key) => data.delete(key),
    };
};

describe('storage', () => {
    let backend;
    let store;

    beforeEach(() => {
        backend = memoryBackend();
        store = createStorage(backend);
    });

    it('builds the per-profile keys', () => {
        expect(STORAGE_KEYS.profileSave(2)).toBe('heroSkills_v23_p2');
        expect(STORAGE_KEYS.borderEffect(3)).toBe('borderEffect_p3');
        expect(STORAGE_KEYS.borderColor(1)).toBe('borderColor_p1');
    });

    it('reads, writes and removes raw values as strings', () => {
        store.set('currentProfile_v1', 2);
        expect(backend.data.get('currentProfile_v1')).toBe('2');
        expect(store.get('currentProfile_v1')).toBe('2');
        store.remove('currentProfile_v1');
        expect(store.get('currentProfile_v1')).toBeNull();
    });

    it('reads the save of a profile', () => {
        backend.setItem('heroSkills_v23_p2', '{"theme":"spy"}');
        expect(store.getProfileSave(2)).toBe('{"theme":"spy"}');
        expect(store.getProfileSave(3)).toBeNull();
    });

    it('falls back to the legacy save for profile 1 only', () => {
        backend.setItem('heroSkills_v23', '{"math":{}}');
        expect(store.getProfileSave(1)).toBe('{"math":{}}');
        expect(store.getProfileSave(2)).toBeNull();
        backend.setItem('heroSkills_v23_p1', '{"skills":{}}');
        expect(store.getProfileSave(1)).toBe('{"skills":{}}');
    });

    it('removes the legacy save with profile 1', () => {
        backend.setItem('heroSkills_v23', 'legacy');
        backend.setItem('heroSkills_v23_p1', 'p1');
        backend.setItem('heroSkills_v23_p2', 'p2');
        store.removeProfileSave(2);
        expect(backend.data.has('heroSkills_v23_p2')).toBe(false);
        expect(backend.data.has('heroSkills_v23')).toBe(true);
        store.removeProfileSave(1);
        expect(backend.data.has('heroSkills_v23_p1')).toBe(false);
        expect(backend.data.has('heroSkills_v23')).toBe(false);
    });

    it('exports every stored game value, JSON decoded when possible', () => {
        backend.setItem('heroSkills_v23_p1', '{"theme":"kpop"}');
        backend.setItem('borderColor_p1', '#FFD700');
        backend.setItem('currentProfile_v1', '1');
        backend.setItem('unrelated', 'ignored');
        expect(store.exportSave()).toEqual({
            version: 1,
            entries: {
                heroSkills_v23_p1: { theme: 'kpop' },
                borderColor_p1: '#FFD700',
                currentProfile_v1: 1,
            },
        });
    });

    it('is bound to localStorage by default', () => {
        storage.set('currentProfile_v1', 3);
        expect(localStorage.getItem('currentProfile_v1')).toBe('3');
    });
});
