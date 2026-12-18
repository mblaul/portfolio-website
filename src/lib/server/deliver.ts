import type { ContactMessage } from '#lib/contact.ts';

export async function deliver(message: ContactMessage): Promise<void> {
	console.info('[contact] new message', message);
}
