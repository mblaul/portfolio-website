import * as v from 'valibot';

export const contactSchema = v.object({
	name: v.pipe(v.string(), v.trim(), v.nonEmpty('Tell me your name'), v.maxLength(100)),
	email: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty('I’ll need an email to write back'),
		v.email('That email doesn’t look quite right'),
		v.maxLength(200)
	),
	message: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty('Say hi, at least'),
		v.maxLength(5000, 'Keep it under 5,000 characters')
	),
	botTrapWebsite: v.optional(v.string(), '')
});

export type ContactMessage = Omit<v.InferOutput<typeof contactSchema>, 'botTrapWebsite'>;
