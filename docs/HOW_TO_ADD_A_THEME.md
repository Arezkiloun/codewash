# How to add a theme

A theme changes the background, the logo, the back of the memory cards and the name of each skill. This guide needs no programming: you copy a block of text and change a few words.

The steps add a fictional theme, `ocean`, as an example.

## 1. Prepare four images

| Image        | Shape                                                                          | Example file name |
| ------------ | ------------------------------------------------------------------------------ | ----------------- |
| Background   | Landscape, at least 1024 pixels wide                                           | `ocean.jpg`       |
| Logo         | Wide (about 4 times wider than tall), PNG or SVG with a transparent background | `ocean_logo.png`  |
| Card back    | Portrait, 2 wide for 3 tall (400 × 600 is enough)                              | `ocean_card.png`  |
| Menu picture | Any landscape image, often the background                                      | `ocean.jpg`       |

Use only images you made or may reuse. Name the files in lowercase, without spaces or accents, and put them in the folder `public/assets/themes/`.

## 2. Describe the theme

Open `src/data/gameData.jsx` in any text editor and find `fantasy: {`. Copy the whole `fantasy` block, from `fantasy: {` to its closing `},`, and paste it just after. Then change the words between quotes:

```js
    ocean: {
        name: 'Ocean',
        style: {
            backgroundImage: `url('assets/themes/ocean.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
        },
        assets: {
            logo: 'assets/themes/ocean_logo.png',
            cardBack: 'assets/themes/ocean_card.png',
            mobs: {},
        },
        skills: {
            reading: { name: 'Message in a Bottle' },
            math: { name: 'Pearl Counting' },
            writing: { name: 'Treasure Map' },
            cleaning: { name: 'Beach Cleaning' },
            memory: { name: 'Shell Pairs' },
            patterns: { name: 'Tides' },
            trivia: { name: 'Sea Quiz' },
        },
    },
```

Keep the seven skills: each one needs a name.

## 3. Show it in the theme menu

In the same file, find `THEMES_LIST` and add one line at the end of the list:

```js
    { id: 'ocean', name: 'Ocean', img: 'assets/themes/ocean.jpg' },
```

The `id` must be the word you wrote before `: {` in step 2.

## 4. French names (optional)

To show the skill names in French, add one line per name in `src/i18n/fr.js`, next to `'Spell Reading': 'Grimoire',`:

```js
    'Pearl Counting': 'Compter les perles',
```

A name without a French line stays in English.

## 5. Check

1. `make play`, then open the sparkles button (Themes & Cosmetics) and pick the new theme. The background, the logo and the skill names change. Play a memory game to see the card back.
2. `make test`. The test `tests/unit/data/themes.test.js` fails if an image of a theme is missing, and `tests/unit/games/registry.test.js` fails if a skill has no name. Its message names the missing file or skill.

## What a theme does not change yet

The mobs, the bosses, the music and the sounds stay the same in every theme. This is debt C-21 in `docs/DEBT.md`.
