import { describe, expect, it } from 'vitest';
import { productionImports } from './production-imports.ts';

const lines = (path: string, source: string) =>
	productionImports.check(path, source).map((violation) => violation.line);

describe('production-imports', () => {
	it('accepts imports of production code and packages', () => {
		const source = [
			"import { __ } from '@wordpress/i18n';",
			"import { layout } from './layout';",
			"export { grid } from '../grid.ts';",
		].join('\n');
		expect(lines('src/gallery/edit.tsx', source)).toEqual([]);
	});

	it('reports imports from test/', () => {
		const source = [
			"import { seed } from '../../test/fixtures/seed';",
			"export * from '../../test/helpers.ts';",
			"const stack = require('../../test/stack');",
			"const lazy = await import('../../test/lazy.ts');",
		].join('\n');
		expect(lines('src/gallery/edit.tsx', source)).toEqual([1, 2, 3, 4]);
	});

	it('reports imports of spec files', () => {
		const source = "import { cases } from './layout.spec';";
		expect(lines('src/gallery/layout.ts', source)).toEqual([1]);
	});

	it('reports PHP includes of test code', () => {
		const source = [
			'<?php',
			"require_once __DIR__ . '/../test/fixtures.php';",
			"include 'Grid.spec.php';",
			"require_once __DIR__ . '/vendor/autoload.php';",
		].join('\n');
		expect(lines('lumen-portfolio.php', source)).toEqual([2, 3]);
	});

	it('applies to production code only', () => {
		expect(productionImports.appliesTo('src/gallery/edit.tsx')).toBe(true);
		expect(productionImports.appliesTo('includes/Plugin.php')).toBe(true);
		expect(productionImports.appliesTo('lumen-portfolio.php')).toBe(true);
		expect(productionImports.appliesTo('src/gallery/edit.spec.tsx')).toBe(
			false,
		);
		expect(productionImports.appliesTo('test/stack/seed.php')).toBe(false);
	});
});
