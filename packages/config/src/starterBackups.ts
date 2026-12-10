/**
 * Saved copies of house playlists, used only when the live playlist cannot be read (removed,
 * made private, or Spotify unreachable) and no earlier copy is cached. Titles and links only.
 * Core salsa list, saved 2026-12-10 from
 * https://open.spotify.com/playlist/44v2tgzwQrncSdI5c3Gs8o (42 songs).
 */
export interface SavedTrack {
  title: string;
  artist: string | null;
  durationMs: number | null;
  sourceUrl: string;
}

export const SALSA_CORE_URL = 'https://open.spotify.com/playlist/44v2tgzwQrncSdI5c3Gs8o';

export const STARTER_BACKUPS: Readonly<Record<string, readonly SavedTrack[]>> = {
  [SALSA_CORE_URL]: [
    {
      title: 'Felices los 4 (feat. Marc Anthony) - Salsa Version',
      artist: 'Maluma, Marc Anthony',
      durationMs: 242319,
      sourceUrl: 'https://open.spotify.com/track/33F4IHQ2JcXWSDXNA9b4tK',
    },
    {
      title: 'Bailando - Official Salsa Version',
      artist: 'Issac Delgado, Gente De Zona, Descemer Bueno',
      durationMs: 273160,
      sourceUrl: 'https://open.spotify.com/track/6GrQRPILAPTUwFrbVduekw',
    },
    {
      title: "Vente Pa' Ca (feat. Maluma) - Versión Salsa",
      artist: 'Ricky Martin, Maluma',
      durationMs: 227118,
      sourceUrl: 'https://open.spotify.com/track/568HRJjxKE0EYxKVtC4ChZ',
    },
    {
      title: 'Borro Cassette - Versión Salsa Choke',
      artist: 'Maluma',
      durationMs: 222312,
      sourceUrl: 'https://open.spotify.com/track/0dXSpgnqKuBpnwQJRzaQlT',
    },
    {
      title: 'Valió la Pena - Salsa Version',
      artist: 'Marc Anthony',
      durationMs: 289293,
      sourceUrl: 'https://open.spotify.com/track/4pUmQqaZklcCOB3rFdWc7g',
    },
    {
      title: 'Tu Con El',
      artist: 'Frankie Ruiz',
      durationMs: 303306,
      sourceUrl: 'https://open.spotify.com/track/6jCo1ni2ikRL8DWuegc92I',
    },
    {
      title: 'Desnúdate Mujer',
      artist: 'Frankie Ruiz',
      durationMs: 289906,
      sourceUrl: 'https://open.spotify.com/track/1WDh9VFgKctmxJ8UbUsiUC',
    },
    {
      title: 'Que Pensabas Tú',
      artist: 'Maelo Ruiz',
      durationMs: 273800,
      sourceUrl: 'https://open.spotify.com/track/2IDVbZKiTfvey0HbL83MXd',
    },
    {
      title: 'Te Va a Doler',
      artist: 'Maelo Ruiz',
      durationMs: 292773,
      sourceUrl: 'https://open.spotify.com/track/4Z9raitdLq9S5yhLOBycKy',
    },
    {
      title: 'Regálame una Noche',
      artist: 'Maelo Ruiz',
      durationMs: 278186,
      sourceUrl: 'https://open.spotify.com/track/7hzgLiAoaM0VR8hx3ZJSof',
    },
    {
      title: 'Será Que Si',
      artist: 'Maelo Ruiz',
      durationMs: 275840,
      sourceUrl: 'https://open.spotify.com/track/710YbYhXto35hyukJOVJhX',
    },
    {
      title: 'Hey Tú',
      artist: 'Maelo Ruiz',
      durationMs: 264426,
      sourceUrl: 'https://open.spotify.com/track/4AzU63nsc6Bgj3t4n8jAMP',
    },
    {
      title: 'Esperando un Nuevo Amor',
      artist: 'Maelo Ruiz',
      durationMs: 279533,
      sourceUrl: 'https://open.spotify.com/track/1BzrtnRSKcIbPfJpsh6hkk',
    },
    {
      title: 'Deseo',
      artist: 'Maelo Ruiz',
      durationMs: 236186,
      sourceUrl: 'https://open.spotify.com/track/1NofuOENcRd4oOjIFibfkQ',
    },
    {
      title: 'Amiga',
      artist: 'Maelo Ruiz',
      durationMs: 255213,
      sourceUrl: 'https://open.spotify.com/track/6zvu6LOEzin9tU4ffLSovC',
    },
    {
      title: 'Juguete a la Suerte',
      artist: 'Maelo Ruiz',
      durationMs: 290746,
      sourceUrl: 'https://open.spotify.com/track/7GJDFRdG00HdFVdFItuhDH',
    },
    {
      title: 'He Vuelto por Ti',
      artist: 'Maelo Ruiz',
      durationMs: 280866,
      sourceUrl: 'https://open.spotify.com/track/4MAK7ticxE3sxXjYxA9bhY',
    },
    {
      title: 'No Te Vayas',
      artist: 'Maelo Ruiz',
      durationMs: 311693,
      sourceUrl: 'https://open.spotify.com/track/5slEZsdvtKsujREYKt2wtZ',
    },
    {
      title: 'Entrégate',
      artist: 'Maelo Ruiz',
      durationMs: 290506,
      sourceUrl: 'https://open.spotify.com/track/3FVDndZkkmRlDoCD3XVdMg',
    },
    {
      title: 'Por Favor Señora',
      artist: 'Maelo Ruiz',
      durationMs: 288240,
      sourceUrl: 'https://open.spotify.com/track/7eTU1390cUcZfze05SleE2',
    },
    {
      title: 'Bésame Así',
      artist: 'Maelo Ruiz',
      durationMs: 273200,
      sourceUrl: 'https://open.spotify.com/track/13XDuIWzAPLmReA2QkD5LS',
    },
    {
      title: 'Mi Mundo Es de Ella',
      artist: 'Maelo Ruiz',
      durationMs: 338693,
      sourceUrl: 'https://open.spotify.com/track/4N102ADAx8aPcigTLi3VwY',
    },
    {
      title: 'Si Volveras a Mí',
      artist: 'Maelo Ruiz',
      durationMs: 290613,
      sourceUrl: 'https://open.spotify.com/track/3GPuofpOKjyiV4yxSIinNy',
    },
    {
      title: 'Aroma de Mujer',
      artist: 'Maelo Ruiz',
      durationMs: 283600,
      sourceUrl: 'https://open.spotify.com/track/0lG1SDHDktYkS9jJ9ocntp',
    },
    {
      title: 'Este Amor',
      artist: 'Maelo Ruiz',
      durationMs: 280306,
      sourceUrl: 'https://open.spotify.com/track/7COfH1gqFoO2Ecbt5FH4RM',
    },
    {
      title: 'Adicto a Ti',
      artist: 'Maelo Ruiz',
      durationMs: 265160,
      sourceUrl: 'https://open.spotify.com/track/3xbn5qWcigU4D8ph7rrBSf',
    },
    {
      title: 'Amor de Cristal',
      artist: 'Maelo Ruiz',
      durationMs: 301333,
      sourceUrl: 'https://open.spotify.com/track/2X7qQoKOxpj8m1ME20Onxb',
    },
    {
      title: 'La Cita',
      artist: 'Alberto Barros',
      durationMs: 288306,
      sourceUrl: 'https://open.spotify.com/track/5tjbIjf57RkHXNnbSjtV3d',
    },
    {
      title: 'Medley Romántico 7',
      artist: 'Alberto Barros',
      durationMs: 261600,
      sourceUrl: 'https://open.spotify.com/track/3bNEcPfnB1prcDvUk2tVdH',
    },
    {
      title: 'La Chica De Chicago',
      artist: 'Alberto Barros',
      durationMs: 253293,
      sourceUrl: 'https://open.spotify.com/track/2rPLMMaqQZY60841KMBht2',
    },
    {
      title: 'Verdades',
      artist: 'Alberto Barros',
      durationMs: 216733,
      sourceUrl: 'https://open.spotify.com/track/3M6YgbliGlFa6gSsvE3JxZ',
    },
    {
      title: 'Fué Su Primera Vez',
      artist: 'Alberto Barros',
      durationMs: 286106,
      sourceUrl: 'https://open.spotify.com/track/2RCsm7z9TrRnNglhmjge8g',
    },
    {
      title: 'La Negra No Quiere',
      artist: 'Alberto Barros',
      durationMs: 266773,
      sourceUrl: 'https://open.spotify.com/track/4LFbkSPdhnMlKTb20gzGET',
    },
    {
      title: 'Cuando Aparezca El Amor',
      artist: 'Alberto Barros',
      durationMs: 276186,
      sourceUrl: 'https://open.spotify.com/track/3vR2eS5cI3WY07EBVqiFqs',
    },
    {
      title: 'Antología',
      artist: 'Alberto Barros',
      durationMs: 447653,
      sourceUrl: 'https://open.spotify.com/track/5omsleoJzk85hy6UocVOiI',
    },
    {
      title: 'Patrona De Los Reclusos',
      artist: 'Alberto Barros',
      durationMs: 286346,
      sourceUrl: 'https://open.spotify.com/track/1CVd1uRGD7PJn78MuBTVGw',
    },
    {
      title: 'Duele Más',
      artist: 'Alberto Barros',
      durationMs: 316453,
      sourceUrl: 'https://open.spotify.com/track/2gm6ahGyjo8pRKcbviOFh4',
    },
    {
      title: 'Medley Rumbero 7',
      artist: 'Alberto Barros',
      durationMs: 290320,
      sourceUrl: 'https://open.spotify.com/track/3BnQHvGbq4caJvN31cX3Si',
    },
    {
      title: 'Bam Bam',
      artist: 'Alberto Barros',
      durationMs: 195973,
      sourceUrl: 'https://open.spotify.com/track/08Eq4jAw4KUsfsoGrPAuM0',
    },
    {
      title: 'Arranca En Fá',
      artist: 'Alberto Barros',
      durationMs: 227973,
      sourceUrl: 'https://open.spotify.com/track/1KGgdWiwdsJ7tvDHc0B9ly',
    },
    {
      title: 'Se Fue Raquel',
      artist: 'Alberto Barros',
      durationMs: 266453,
      sourceUrl: 'https://open.spotify.com/track/1D1YviGMVlBxThDn217NUU',
    },
    {
      title: 'Pegaso',
      artist: 'Alberto Barros',
      durationMs: 237240,
      sourceUrl: 'https://open.spotify.com/track/1NrO1XBN0ZaNIO38LySO3L',
    },
  ],
};
