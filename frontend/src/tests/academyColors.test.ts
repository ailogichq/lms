import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import { colors as frappeColors } from 'frappe-ui/tailwind/tokens'
import { academyColors } from '../../tailwind/academy.js'

// Compiled on their own, like safeAreaUtilities.test.ts: the frappe-ui preset
// cannot be loaded under vitest, so tailwind.config.js is checked as source.
const compile = async (markup: string): Promise<string> => {
	const result = await postcss([
		tailwindcss({
			content: [{ raw: markup, extension: 'html' }],
			theme: { extend: { colors: academyColors } },
		}),
	]).process('@tailwind utilities;', { from: undefined })
	return result.css
}

const STEPS = [
	'50',
	'100',
	'200',
	'300',
	'400',
	'500',
	'600',
	'700',
	'800',
	'900',
	'950',
]

describe('AI Academy brand colours', () => {
	it('has every step of every family the Figma design system defines', () => {
		expect(Object.keys(academyColors).sort()).toEqual([
			'error',
			'neutral',
			'primary',
			'secondary',
			'success',
			'warning',
		])
		for (const shades of Object.values(academyColors)) {
			expect(Object.keys(shades)).toEqual(STEPS)
			for (const value of Object.values(shades)) {
				expect(value).toMatch(/^#[0-9a-f]{6}$/)
			}
		}
	})

	it('does not shadow a frappe-ui colour family', () => {
		const frappeFamilies = Object.keys(frappeColors.light)
		for (const family of Object.keys(academyColors)) {
			expect(frappeFamilies).not.toContain(family)
		}
	})

	it('compiles to utilities with opacity support', async () => {
		const css = await compile(
			'<div class="bg-primary-400 text-secondary-950/50"></div>',
		)
		expect(css).toContain('rgb(255 126 55 / var(--tw-bg-opacity')
		expect(css).toContain('rgb(34 43 73 / 0.5)')
	})

	it('is wired into tailwind.config.js', () => {
		const config = readFileSync(
			resolve(__dirname, '../../tailwind.config.js'),
			'utf8',
		)
		expect(config).toMatch(
			/import \{ academyColors \} from '\.\/tailwind\/academy\.js'/,
		)
		expect(config).toMatch(/colors: academyColors/)
	})
})
