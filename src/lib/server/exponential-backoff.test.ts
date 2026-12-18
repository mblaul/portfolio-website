import { describe, expect, test } from 'bun:test';
import {
	PermanentFailure,
	RetryableFailure,
	delayBeforeRetry,
	retryWithExponentialBackoff,
	type BackoffSchedule
} from './exponential-backoff.ts';

const schedule: BackoffSchedule = { maxAttempts: 5, firstDelayMilliseconds: 1000, longestDelayMilliseconds: 5000 };
const noJitter = () => 0.5;

function failingTimes(failures: Error[]) {
	let calls = 0;
	const attempt = async () => {
		calls++;
		const failure = failures.shift();
		if (failure) throw failure;
		return 'sent';
	};
	return { attempt, calls: () => calls };
}

function recordingSleep() {
	const waits: number[] = [];
	return { sleep: async (milliseconds: number) => void waits.push(milliseconds), waits };
}

describe('delayBeforeRetry', () => {
	test('doubles each retry and stops at the longest delay', () => {
		const delays = [1, 2, 3, 4, 5].map((retry) => delayBeforeRetry(retry, schedule, noJitter));
		expect(delays).toEqual([1000, 2000, 4000, 5000, 5000]);
	});

	test('jitters by at most a fifth either way', () => {
		expect(delayBeforeRetry(1, schedule, () => 0)).toBe(800);
		expect(delayBeforeRetry(1, schedule, () => 1)).toBe(1200);
	});
});

describe('retryWithExponentialBackoff', () => {
	test('retries retryable failures with growing waits until one succeeds', async () => {
		const { attempt, calls } = failingTimes([new RetryableFailure('503'), new RetryableFailure('503')]);
		const { sleep, waits } = recordingSleep();
		expect(await retryWithExponentialBackoff(attempt, { schedule, sleep })).toBe('sent');
		expect(calls()).toBe(3);
		expect(waits).toHaveLength(2);
		expect(waits[1]).toBeGreaterThan(waits[0]);
	});

	test('waits at least as long as the server asks', async () => {
		const { attempt } = failingTimes([new RetryableFailure('429', 30_000)]);
		const { sleep, waits } = recordingSleep();
		await retryWithExponentialBackoff(attempt, { schedule, sleep });
		expect(waits).toEqual([30_000]);
	});

	test('gives up on a permanent failure without retrying', async () => {
		const { attempt, calls } = failingTimes([new PermanentFailure('401')]);
		const { sleep } = recordingSleep();
		await expect(retryWithExponentialBackoff(attempt, { schedule, sleep })).rejects.toThrow('401');
		expect(calls()).toBe(1);
	});

	test('gives up after the last attempt', async () => {
		const failures = Array.from({ length: 10 }, () => new RetryableFailure('503'));
		const { attempt, calls } = failingTimes(failures);
		const { sleep } = recordingSleep();
		await expect(retryWithExponentialBackoff(attempt, { schedule, sleep })).rejects.toThrow('503');
		expect(calls()).toBe(schedule.maxAttempts);
	});
});
