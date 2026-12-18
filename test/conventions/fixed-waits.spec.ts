import { describe, expect, it } from 'vitest';
import { fixedWaits } from './fixed-waits.ts';

const lines = (path: string, source: string) =>
	fixedWaits.check(path, source).map((violation) => violation.line);

describe('fixed-waits', () => {
	it('reports Playwright timeouts', () => {
		const source = 'await page.waitForTimeout(500);';
		expect(lines('test/integration/gallery/grid.test.ts', source)).toEqual([1]);
	});

	it('reports setTimeout and sleep helpers', () => {
		const source = [
			'await new Promise((done) => setTimeout(done, 100));',
			'await sleep(100);',
		].join('\n');
		expect(lines('src/view.spec.ts', source)).toEqual([1, 2]);
	});

	it('accepts waiting for a state', () => {
		const source = [
			"await expect(page.getByRole('img')).toBeVisible();",
			"await page.waitForResponse('**/wp-json/**');",
		].join('\n');
		expect(lines('test/integration/gallery/grid.test.ts', source)).toEqual([]);
	});

	it('reports sleep in shell scripts but not in comments', () => {
		const source = [
			'# never sleep here',
			'start_stack',
			'sleep 2',
			'docker compose up --wait && sleep 1',
		].join('\n');
		expect(lines('test/stack/stack.sh', source)).toEqual([3, 4]);
	});

	it('reports sleep in PHP tests', () => {
		const source = '<?php\nusleep( 1000 );\nsleep(1);\n$asleep = 1;';
		expect(lines('includes/Rendering/Grid.spec.php', source)).toEqual([2, 3]);
	});

	it('applies to test code only', () => {
		expect(fixedWaits.appliesTo('test/stack/stack.sh')).toBe(true);
		expect(fixedWaits.appliesTo('src/view.spec.ts')).toBe(true);
		expect(fixedWaits.appliesTo('src/view.ts')).toBe(false);
	});
});
