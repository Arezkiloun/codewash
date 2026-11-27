// Charge une liste d'images et signale la progression de 0 à 100.
// Une image en erreur compte comme chargée : elle ne doit pas bloquer le jeu.
const defaultLoadImage = (url) =>
    new Promise((resolve) => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = resolve;
        image.src = url;
    });

export const preloadImages = (urls, onProgress, loadImage = defaultLoadImage) => {
    if (urls.length === 0) {
        onProgress(100);
        return Promise.resolve();
    }
    let done = 0;
    const tick = () => {
        done += 1;
        onProgress(Math.round((done / urls.length) * 100));
    };
    return Promise.all(
        urls.map((url) =>
            loadImage(url)
                .catch(() => {})
                .then(tick),
        ),
    ).then(() => {});
};
