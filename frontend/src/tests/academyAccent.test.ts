/**
 * src/styles/academy.css brands frappe-ui's solid Button and active SidebarItem
 * by matching their markup. These tests pin that markup, so a frappe-ui upgrade
 * that renames a class or data attribute fails here instead of the portal
 * silently going back to grey, and check the stylesheet compiles to the colours.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'
import { Button, SidebarItem, Switch } from 'frappe-ui'
import { academyColors } from '../../tailwind/academy.js'

const STYLES = resolve(__dirname, '../styles/academy.css')

const compile = async (): Promise<string> => {
	const result = await postcss([
		tailwindcss({
			content: [{ raw: '', extension: 'html' }],
			theme: { extend: { colors: academyColors } },
		}),
	]).process(readFileSync(STYLES, 'utf8'), { from: STYLES })
	return result.css
}

describe('frappe-ui markup the brand accent relies on', () => {
	it('paints a solid button with surface-gray-10 on a <button>', () => {
		const button = mount(Button, { props: { variant: 'solid', label: 'Enrol' } })
		const el = button.find('button')
		expect(el.exists()).toBe(true)
		expect(el.classes()).toContain('bg-surface-gray-10')
	})

	it('does not paint a disabled solid button with surface-gray-10', () => {
		const button = mount(Button, {
			props: { variant: 'solid', label: 'Enrol', disabled: true },
		})
		expect(button.find('button').classes()).not.toContain('bg-surface-gray-10')
	})

	it('gives an "on" switch the same class, with role="switch" to tell it apart', () => {
		const toggle = mount(Switch, { props: { modelValue: true } })
		const painted = toggle.find('.bg-surface-gray-10')
		expect(painted.exists()).toBe(true)
		expect(painted.attributes('role')).toBe('switch')
	})

	it('marks the active sidebar item with data-slot and data-state', () => {
		const item = mount(SidebarItem, { props: { label: 'Courses', active: true } })
		const root = item.find('[data-slot="sidebar-item"]')
		expect(root.exists()).toBe(true)
		expect(root.attributes('data-state')).toBe('active')
	})
})

describe('academy.css', () => {
	it('is loaded by the app stylesheet', () => {
		const index = readFileSync(resolve(__dirname, '../index.css'), 'utf8')
		expect(index).toContain("@import './styles/academy.css';")
	})

	it('compiles to Primary 700 with white text for buttons and the active link', async () => {
		const css = await compile()
		const primary700 = /background-color: #c72c07/
		const rule = (selector: string) =>
			css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)))
		expect(rule(":is(button, a).bg-surface-gray-10:not([role='switch']) {")).toMatch(
			primary700
		)
		expect(rule("[data-slot='sidebar-item'][data-state='active'] {")).toMatch(
			primary700
		)
		expect(css).not.toContain("theme('")
	})

	it('tints the active bottom-bar tab orange, lighter in dark mode', async () => {
		const css = await compile()
		const rule = (selector: string) =>
			css.slice(css.indexOf(selector), css.indexOf('}', css.indexOf(selector)))
		expect(rule("nav > button[aria-current='page'] > :is(svg, span) {")).toMatch(
			/color: #c72c07/
		)
		expect(
			rule("[data-theme='dark'] nav > button[aria-current='page'] > :is(svg, span) {")
		).toMatch(/color: #ff7e37/)
	})
})

describe('MobileLayout markup the bottom-bar accent relies on', () => {
	// The rules match `nav > button[aria-current='page']` and its direct svg,
	// span and ringed avatar children; this fails if the bar is restructured.
	const layout = readFileSync(
		resolve(__dirname, '../components/Layouts/MobileLayout.vue'),
		'utf8'
	)
	const nav = layout.slice(layout.indexOf('<nav'), layout.indexOf('</nav>'))

	it('marks the active tab button with aria-current="page" inside the nav', () => {
		expect(nav).toMatch(/<button[^>]*:aria-current="isActive\(tab\) \? 'page' : undefined"/)
	})

	it('keeps the icon, label and ringed avatar as direct children of the button', () => {
		expect(nav).toMatch(/<component[\s\S]*?:is="icons\[tab\.icon\]"/)
		expect(nav).toMatch(/<span[\s\S]*?tabLabel\(tab\.label\)/)
		expect(nav).toContain("ring-2")
	})
})
