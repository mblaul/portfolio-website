import { query } from '$app/server';

export type Project = {
	title: string;
	summary: string;
	reactions: string;
	href?: string;
};

const projects: Project[] = [
	{
		title: 'Project 1',
		summary:
			'A short description of what this project is, what it was built with, and what made it fun to work on.',
		reactions: '😭 🤪 😊'
	},
	{
		title: 'Project 2',
		summary:
			'A short description of what this project is, what it was built with, and what made it fun to work on.',
		reactions: '😭 🤪 😊'
	},
	{
		title: 'Project 3',
		summary:
			'A short description of what this project is, what it was built with, and what made it fun to work on.',
		reactions: '😭 🤪 😊'
	}
];

export const getProjects = query(async () => projects);
