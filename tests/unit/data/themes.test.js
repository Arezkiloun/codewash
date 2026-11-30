import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describe, it, expect } from 'vitest';
import { THEME_CONFIG, THEMES_LIST } from '@/data/gameData';

const existsInPublic = (src) => fs.existsSync(path.join(process.cwd(), 'public', src));

const imagesOf = (id) => {
    const theme = THEME_CONFIG[id];
    const background = theme.style.backgroundImage.match(/url\('(.+)'\)/)[1];
    const menuImage = THEMES_LIST.find((entry) => entry.id === id).img;
    return [background, menuImage, theme.assets.logo, theme.assets.cardBack, ...Object.values(theme.assets.mobs)];
};

describe('themes', () => {
    it('shows every configured theme in the theme menu, and only those', () => {
        expect(THEMES_LIST.map((entry) => entry.id)).toEqual(Object.keys(THEME_CONFIG));
    });

    it.each(Object.keys(THEME_CONFIG))('finds every image of the %s theme in public/', (id) => {
        const missing = imagesOf(id).filter((src) => !existsInPublic(src));
        expect(missing).toEqual([]);
    });
});
