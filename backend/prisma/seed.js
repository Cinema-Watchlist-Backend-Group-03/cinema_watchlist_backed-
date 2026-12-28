require('dotenv').config();

const bcrypt = require('bcryptjs');
const { PrismaClient } = require('../src/generated/prisma');

const prisma = new PrismaClient();

const movies = [
    {
        title: 'The Last Projection',
        description: 'A small cinema owner fights to keep a neighborhood theater open.',
        genre: 'Drama',
        duration: 108,
        release_date: new Date('2025-10-10T00:00:00.000Z'),
    },
    {
        title: 'Midnight at Siam',
        description: 'A late-night train journey brings strangers together in Bangkok.',
        genre: 'Thriller',
        duration: 116,
        release_date: new Date('2025-11-21T00:00:00.000Z'),
    },
    {
        title: 'Orbit of Ashes',
        description: 'A repair crew searches for a way home from a damaged space station.',
        genre: 'Science Fiction',
        duration: 124,
        release_date: new Date('2025-12-05T00:00:00.000Z'),
    },
    { title: 'Inception', description: 'A skilled thief enters people’s dreams to steal secrets.', genre: 'Science Fiction', duration: 148, release_date: new Date('2010-07-16T00:00:00.000Z') },
    { title: 'Interstellar', description: 'Explorers travel beyond this galaxy to find a future for humanity.', genre: 'Science Fiction', duration: 169, release_date: new Date('2014-11-07T00:00:00.000Z') },
    { title: 'The Dark Knight', description: 'Batman faces a criminal who pushes Gotham into chaos.', genre: 'Action', duration: 152, release_date: new Date('2008-07-18T00:00:00.000Z') },
    { title: 'Avatar', description: 'A former Marine joins the Na’vi on the moon Pandora.', genre: 'Adventure', duration: 162, release_date: new Date('2009-12-18T00:00:00.000Z') },
    { title: 'Titanic', description: 'Two passengers meet aboard the RMS Titanic.', genre: 'Romance', duration: 195, release_date: new Date('1997-12-19T00:00:00.000Z') },
];

async function seedMovies() {
    const seededMovies = [];

    for (const movieData of movies) {
        const existingMovie = await prisma.movies.findFirst({ where: { title: movieData.title } });
        const movie = existingMovie || await prisma.movies.create({ data: movieData });
        const genre = await prisma.genres.upsert({ where: { name: movieData.genre }, update: {}, create: { name: movieData.genre } });
        await prisma.movie_genres.upsert({
            where: { movie_id_genre_id: { movie_id: movie.id, genre_id: genre.id } },
            update: {},
            create: { movie_id: movie.id, genre_id: genre.id },
        });
        seededMovies.push(movie);
        console.log(`${existingMovie ? 'Kept' : 'Inserted'} movie: ${movie.title}`);
    }

    const showDate = new Date();
    showDate.setUTCDate(showDate.getUTCDate() + 1);
    showDate.setUTCHours(0, 0, 0, 0);

    for (const [index, movie] of seededMovies.entries()) {
        const startTime = new Date(Date.UTC(1970, 0, 1, 13 + index * 3, 0, 0));
        const existingShowtime = await prisma.showtimes.findFirst({
            where: { movie_id: movie.id, show_date: showDate, start_time: startTime },
        });

        if (existingShowtime) {
            console.log(`Kept existing showtime for ${movie.title}`);
            continue;
        }

        await prisma.showtimes.create({
            data: { movie_id: movie.id, show_date: showDate, start_time: startTime, ticket_price: 250 },
        });
        console.log(`Inserted showtime for ${movie.title}`);
    }
}

async function seedPrivilegedUser(role, emailKey, passwordKey, defaultName) {
    const email = process.env[emailKey]?.trim().toLowerCase();
    const password = process.env[passwordKey];
    if (!email && !password) return;
    if (!email || !password || password.length < 12) {
        throw new Error(`${emailKey} and ${passwordKey} must both be set; the password must be at least 12 characters.`);
    }
    const password_hash = await bcrypt.hash(password, 12);
    await prisma.users.upsert({
        where: { email },
        update: { role, password_hash },
        create: { full_name: process.env[`${role.toUpperCase()}_NAME`] || defaultName, email, password_hash, role },
    });
    console.log(`${role} seed account configured for ${email}.`);
}

seedMovies()
    .then(() => seedPrivilegedUser('admin', 'SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'Cinema Admin'))
    .then(() => seedPrivilegedUser('cinema_owner', 'SEED_CINEMA_OWNER_EMAIL', 'SEED_CINEMA_OWNER_PASSWORD', 'Cinema Owner'))
    .catch((error) => {
        console.error('Database seed failed:', error.message);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
