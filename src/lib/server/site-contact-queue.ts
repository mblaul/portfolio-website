import { CONTACT_DATABASE_PATH } from '$app/env/private';
import { openContactQueue, type ContactQueue } from '#lib/server/contact-queue.ts';

let openedQueue: ContactQueue | undefined;

export function siteContactQueue(): ContactQueue {
	openedQueue ??= openContactQueue(CONTACT_DATABASE_PATH);
	return openedQueue;
}
