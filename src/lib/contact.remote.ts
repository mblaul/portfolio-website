import { form } from '$app/server';
import { contactSchema } from '#lib/contact.ts';
import { deliver } from '#lib/server/deliver.ts';

const pretendSentToBots = { sent: true };

export const sendMessage = form(contactSchema, async ({ botTrapWebsite, ...message }) => {
	const filledInByBot = botTrapWebsite !== '';
	if (filledInByBot) return pretendSentToBots;

	await deliver(message);
	return { sent: true };
});
