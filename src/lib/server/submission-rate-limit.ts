const SUBMISSIONS_ALLOWED_PER_WINDOW = 3;
const WINDOW_MILLISECONDS = 60 * 60 * 1000;

const recentSubmissionTimesByClient = new Map<string, number[]>();

function forgetExpiredSubmissions(now: number) {
	for (const [client, times] of recentSubmissionTimesByClient) {
		const stillInWindow = times.filter((time) => now - time < WINDOW_MILLISECONDS);
		if (stillInWindow.length) recentSubmissionTimesByClient.set(client, stillInWindow);
		else recentSubmissionTimesByClient.delete(client);
	}
}

export function takeSubmissionSlot(clientAddress: string): boolean {
	const now = Date.now();
	forgetExpiredSubmissions(now);
	const times = recentSubmissionTimesByClient.get(clientAddress) ?? [];
	if (times.length >= SUBMISSIONS_ALLOWED_PER_WINDOW) return false;
	recentSubmissionTimesByClient.set(clientAddress, [...times, now]);
	return true;
}
