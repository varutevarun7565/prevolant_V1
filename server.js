'use strict';

const { createApp } = require('./src/app');
const C = require('./src/crypto');

async function start() {
    const ctx = createApp();

    const email = process.env.INIT_ADMIN_EMAIL;
    const password = process.env.INIT_ADMIN_PASSWORD;

    if (email && password) {
        const owner = ctx.db.prepare(
            "SELECT id FROM users WHERE role = 'owner'"
        ).get();

        if (!owner) {
            if (password.length < 20) {
                throw new Error('Admin password is too short');
            }

            const hash = await C.hashPassword(password);

            const result = ctx.db.prepare(`
                INSERT INTO users
                (email, name, role, pass_hash,
                 must_change_pw, created_at)
                SELECT ?, ?, 'owner', ?, 1, ?
                WHERE NOT EXISTS (
                    SELECT 1 FROM users WHERE role = 'owner'
                )
            `).run(
                email,
                'PREVOLANT Admin',
                hash,
                Date.now()
            );

            if (result.changes) {
                console.log('Production owner created successfully');
            }
        }
    }

    const server = ctx.app.listen(ctx.cfg.port, () => {
        console.log('PREVOLANT server running');
    });

    const stop = () => server.close(() => {
        ctx.close();
        process.exit(0);
    });

    process.on('SIGTERM', stop);
    process.on('SIGINT', stop);
}

start().catch(() => {
    console.error('Server initialization failed');
    process.exit(1);
});