export class PermanentFailure extends Error {}

export class RetryableFailure extends Error {
	constructor(
		message: string,
		readonly minimumWaitMilliseconds = 0
	) {
		super(message);
	}
}

export type BackoffSchedule = {
	maxAttempts: number;
	firstDelayMilliseconds: number;
	longestDelayMilliseconds: number;
};

export const DEFAULT_BACKOFF: BackoffSchedule = {
	maxAttempts: 7,
	firstDelayMilliseconds: 1000,
	longestDelayMilliseconds: 60_000
};

const JITTER_SHARE = 0.2;

export function delayBeforeRetry(retryNumber: number, schedule: BackoffSchedule, random = Math.random) {
	const doubled = schedule.firstDelayMilliseconds * 2 ** (retryNumber - 1);
	const capped = Math.min(doubled, schedule.longestDelayMilliseconds);
	const jitter = capped * JITTER_SHARE * (random() * 2 - 1);
	return Math.round(capped + jitter);
}

const sleepFor = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export async function retryWithExponentialBackoff<Result>(
	attempt: () => Promise<Result>,
	{
		schedule = DEFAULT_BACKOFF,
		sleep = sleepFor,
		onRetry = () => {}
	}: {
		schedule?: BackoffSchedule;
		sleep?: (milliseconds: number) => Promise<unknown>;
		onRetry?: (failure: RetryableFailure, retryNumber: number, waitMilliseconds: number) => void;
	} = {}
): Promise<Result> {
	for (let attemptNumber = 1; ; attemptNumber++) {
		try {
			return await attempt();
		} catch (failure) {
			const isLastAttempt = attemptNumber >= schedule.maxAttempts;
			if (!(failure instanceof RetryableFailure) || isLastAttempt) throw failure;
			const wait = Math.max(delayBeforeRetry(attemptNumber, schedule), failure.minimumWaitMilliseconds);
			onRetry(failure, attemptNumber, wait);
			await sleep(wait);
		}
	}
}
