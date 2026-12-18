import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { ContactMessage } from '#lib/contact.ts';

export type QueuedMessage = ContactMessage & {
	id: number;
	receivedAt: string;
};

export function openContactQueue(databasePath: string) {
	mkdirSync(dirname(databasePath), { recursive: true });
	const database = new Database(databasePath, { create: true, strict: true });
	database.run('PRAGMA journal_mode = WAL');
	database.run(`
		CREATE TABLE IF NOT EXISTS contact_messages (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			email TEXT NOT NULL,
			message TEXT NOT NULL,
			received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			notification_sent TEXT
		)
	`);
	database.run(
		'CREATE INDEX IF NOT EXISTS contact_messages_awaiting_notification ON contact_messages (id) WHERE notification_sent IS NULL'
	);

	const insertMessage = database.query(
		'INSERT INTO contact_messages (name, email, message) VALUES ($name, $email, $message)'
	);
	const selectAwaitingNotification = database.query<QueuedMessage, []>(
		'SELECT id, name, email, message, received_at AS receivedAt FROM contact_messages WHERE notification_sent IS NULL ORDER BY id'
	);
	const selectLastNotificationTime = database.query<{ lastSent: string | null }, []>(
		'SELECT max(notification_sent) AS lastSent FROM contact_messages'
	);
	const markOneNotified = database.query(
		"UPDATE contact_messages SET notification_sent = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = $id AND notification_sent IS NULL"
	);
	const markAllNotified = database.transaction((ids: number[]) => {
		for (const id of ids) markOneNotified.run({ id });
	});

	return {
		enqueue: (message: ContactMessage) => insertMessage.run(message),
		awaitingNotification: () => selectAwaitingNotification.all(),
		lastNotificationTime: () => selectLastNotificationTime.get()?.lastSent ?? null,
		markNotified: (messages: QueuedMessage[]) => markAllNotified(messages.map((message) => message.id)),
		close: () => database.close()
	};
}

export type ContactQueue = ReturnType<typeof openContactQueue>;
