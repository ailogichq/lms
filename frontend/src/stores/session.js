import { defineStore } from 'pinia'
import { createResource } from 'frappe-ui'
import { usersStore } from './user'
import { forgetContinuePanelClosed } from '@/utils/continuePanel'
import { computed, reactive, ref } from 'vue'

export const sessionStore = defineStore('lms-session', () => {
	let { userResource } = usersStore()
	const brand = reactive({})

	function sessionUser() {
		let cookies = new URLSearchParams(document.cookie.split('; ').join('&'))
		let _sessionUser = cookies.get('user_id')
		// A first visit carries no user_id cookie at all, and is a guest too:
		// get_user_info is not open to guests, so asking would only fail.
		if (!_sessionUser || _sessionUser === 'Guest') {
			_sessionUser = null
		} else {
			userResource.reload()
		}
		return _sessionUser
	}

	let user = ref(sessionUser())
	const isLoggedIn = computed(() => !!user.value)

	const logout = createResource({
		url: 'logout',
		onSuccess() {
			userResource.reset()
			user.value = null
			// A closed continue-your-course panel comes back on the next sign-in.
			forgetContinuePanelClosed()
			window.location.reload()
		},
	})

	const branding = createResource({
		url: 'lms.lms.api.get_branding',
		cache: 'brand',
		auto: true,
		onSuccess(data) {
			brand.name = data.app_name
			brand.logo = data.app_logo
			brand.favicon =
				data.favicon?.file_url || '/assets/lms/frontend/learning.svg'
		},
	})

	// academy: the site's brand name wherever the product names itself, so the
	// install prompt and onboarding stop saying "Frappe Learning" on a branded
	// site. Website Settings' app_name defaults to "Frappe", which is not a brand.
	const brandName = computed(() =>
		brand.name && brand.name !== 'Frappe'
			? brand.name
			: __('Frappe Learning')
	)

	return {
		user,
		isLoggedIn,
		logout,
		brand,
		brandName,
		branding,
	}
})
