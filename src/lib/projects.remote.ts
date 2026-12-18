import { query } from '$app/server';

export type Project = {
	title: string;
	year: number;
	summary: string;
	stack: string[];
	repository: string;
};

const githubRepository = (name: string) => `https://github.com/mblaul/${name}`;

const projectsNewestFirst: Project[] = [
	{
		title: 'howdidyouknow',
		year: 2026,
		summary:
			'A wishlist you share with the people who’ll actually buy from it. Paste a link and it pulls in the product’s image and title. Friends mark what they’ve bought, and you never see which. You sign in with a link sent to your email. It’s my second go at this idea after Giftly, rebuilt in SvelteKit with Postgres.',
		stack: ['SvelteKit', 'Postgres', 'Drizzle'],
		repository: githubRepository('howdidyouknow')
	},
	{
		title: 'jijiui',
		year: 2026,
		summary:
			'My own small CSS framework: a reset, spacing and type scales, a palette with generated shades, and light and dark themes that follow the system setting but can be overridden. Plain CSS bundled with PostCSS, no JavaScript. This site’s theming is built on it.',
		stack: ['CSS', 'PostCSS'],
		repository: githubRepository('jijiui')
	},
	{
		title: 'hajou',
		year: 2024,
		summary:
			'A habit tracker with a stopwatch on every entry. Start and stop as often as you like and it keeps a running total. Turbo Streams update the timer without a page reload.',
		stack: ['Rails', 'Hotwire', 'Tailwind'],
		repository: githubRepository('hajou')
	},
	{
		title: 'Home purchase budget calculator',
		year: 2024,
		summary:
			'Enter your savings and monthly expenses. It sets aside six months of expenses, then colors a table of house prices and down payments from green to red by how well the rest covers them. Tap a row for the monthly mortgage, taxes and insurance. Plain TypeScript, no framework.',
		stack: ['TypeScript', 'Bun'],
		repository: githubRepository('home-purchase-budget-calculator')
	},
	{
		title: 'wordle-checker',
		year: 2022,
		summary:
			'Type a starting word and find out whether it’s already been a Wordle answer. One HTML page and plain JavaScript.',
		stack: ['HTML', 'JavaScript'],
		repository: githubRepository('wordle-checker')
	},
	{
		title: 'skypi',
		year: 2019,
		summary:
			'My senior capstone: a network of Raspberry Pi weather stations reporting temperature, humidity and pressure. I built the whole web application, front end and back end: a Rails GraphQL API that stores each station’s readings and a React app that shows them.',
		stack: ['Rails', 'GraphQL', 'React', 'Apollo'],
		repository: githubRepository('skypi')
	}
];

export const getProjects = query(async () => projectsNewestFirst);
