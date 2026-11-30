export interface Taste {
    title: string;
    isMandatory?: boolean;
    isPrivate?: boolean;
}

export const TASTES: Taste[] = [
    { title: 'cinematicWork' },
    { title: 'televisionWork' },
    { title: 'literaryWork' },
    { title: 'comicBook' },
    { title: 'videoGame' },
    { title: 'playedSport' },
    { title: 'watchedSport' },
    { title: 'supporting' },
    { title: 'musicalGenre' },
    { title: 'musicalArtist' },
    { title: 'instrument' },
    { title: 'personality' },
    { title: 'dreamProfession' },
    { title: 'food' },
    { title: 'color' },
    { title: 'religion' },
    { title: 'politicalIdeology' },
    { title: 'dreamCountry' },
    { title: 'birthdate' },
    { title: 'number' },
    { title: 'realCountry', isMandatory: true },
    { title: 'name', isMandatory: true }
];

export const MANDATORY_TASTE_TITLES = TASTES.filter((taste) => taste.isMandatory).map((taste) => taste.title);