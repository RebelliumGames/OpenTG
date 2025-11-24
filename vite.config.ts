import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import path from 'path';
import tsconfig from './tsconfig.json' with { type: 'json' };

const aliasPaths = Object.entries(tsconfig.compilerOptions.paths).map(([find, [replacement]]) => {
	find = find.replace('/*', '');
	replacement = replacement.replace('/*', '');

	return { find, replacement: path.resolve(replacement) };
});

//quick fix for tauri migration
//redirect old api path to plugin-fs
const quickAlias = { find: '@tauri-apps/api/fs', replacement: "@tauri-apps/plugin-fs"};

const extraAliases = [
	quickAlias,
];

export default defineConfig(({ command, mode }) => {
	return {
		plugins: [sveltekit()],
		esbuild: {
			drop:
				command === 'build' && (mode === 'platform-web' || mode === 'platform-windows')
					? ['console', 'debugger']
					: []
		},

    resolve: {
      alias: [...aliasPaths, ...extraAliases]
    }
	};
});
