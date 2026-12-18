export type Role = {
	article: 'a' | 'an';
	title: string;
	titleBackground: string;
	tagline: [firstLine: string, secondLine: string];
};

export const roles: Role[] = [
	{
		article: 'a',
		title: 'Software Engineer',
		titleBackground: '#b22f00',
		tagline: ['that loves experimenting', 'with new technologies.']
	},
	{
		article: 'an',
		title: 'AI Enthusiast',
		titleBackground: '#2c6e85',
		tagline: ['that enjoys designing', 'intelligent automated workflows.']
	},
	{
		article: 'a',
		title: 'Design Hobbyist',
		titleBackground: '#c25e0e',
		tagline: ['that geeks out on producing', 'interesting and inviting experiences.']
	},
	{
		article: 'a',
		title: 'Cat Dad',
		titleBackground: '#6e4a8e',
		tagline: ['that treasures cozy moments', 'with my two black cats.']
	}
];
