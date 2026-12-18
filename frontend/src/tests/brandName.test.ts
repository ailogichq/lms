// The product names itself with the site's brand (Website Settings' app_name)
// in the install prompt and the onboarding panel, falling back to "Frappe
// Learning" when no brand is set. app_name defaults to "Frappe", which counts
// as unset.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('frappe-ui', () => ({
	createResource: () => ({ reload: vi.fn(), reset: vi.fn(), data: null }),
}))
vi.mock('@/stores/user', () => ({
	usersStore: () => ({ userResource: { reload: vi.fn(), reset: vi.fn() } }),
}))

import { sessionStore } from '@/stores/session'

window.__ = (text: string): string => text

beforeEach(() => {
	setActivePinia(createPinia())
})

describe('sessionStore.brandName', () => {
	it('is the brand name when one is set', () => {
		const session = sessionStore()
		session.brand.name = 'AI Academy'
		expect(session.brandName).toBe('AI Academy')
	})

	it('falls back to Frappe Learning when none is set', () => {
		const session = sessionStore()
		expect(session.brandName).toBe('Frappe Learning')
	})

	it("treats Website Settings' default app_name, Frappe, as unset", () => {
		const session = sessionStore()
		session.brand.name = 'Frappe'
		expect(session.brandName).toBe('Frappe Learning')
	})
})

describe('components that name the product', () => {
	const read = (path: string) => readFileSync(resolve(__dirname, '..', path), 'utf8')

	it.each(['components/InstallPrompt.vue', 'components/Sidebar/AppSidebar.vue'])(
		'%s uses brandName, not a fixed "Frappe Learning"',
		(path) => {
			const source = read(path)
			expect(source).not.toContain('Frappe Learning')
			expect(source).toContain('brandName')
		}
	)
})
