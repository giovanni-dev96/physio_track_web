import { defineConfig, env } from 'prisma/config'
import 'dotenv/config'

export default defineConfig({
    schema: 'prisma/schema.prisma',
    migrations: {
        path: 'prisma/migrations',
        seed: 'tsx ./prisma/seed.ts',
    },
    datasource: {
        // url: `postgresql://${env('POSTGRES_USER')}:${env('POSTRGRES_PASSWORD')}@db:5432/${env('POSTGRES_DB')}?schema=public`,
        url: env('DATABASE_URL')
    },
})