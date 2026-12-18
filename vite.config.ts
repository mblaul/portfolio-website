import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const isLibraryFile = (filename: string) => filename.split(/[/\\]/).includes('node_modules');
const RUNES_EVERYWHERE_BUT_LIBRARIES = ({ filename }: { filename: string }) =>
	isLibraryFile(filename) ? undefined : true;

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter(),
			compilerOptions: {
				runes: RUNES_EVERYWHERE_BUT_LIBRARIES,
				experimental: {
					async: true
				}
			},
			experimental: {
				remoteFunctions: true
			}
		})
	]
});
