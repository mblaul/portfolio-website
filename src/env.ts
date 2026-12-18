import { defineEnvVars } from '@sveltejs/kit/env';
import { DEFAULT_CONTACT_DATABASE_PATH } from '#lib/server/contact-database-path.ts';

export const variables = defineEnvVars({
	CONTACT_DATABASE_PATH: {
		description: 'SQLite file that queues contact form messages for the digest email',
		schema: (path) => path || DEFAULT_CONTACT_DATABASE_PATH
	}
});
