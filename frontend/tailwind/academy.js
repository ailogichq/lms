// academy: AI Academy brand palettes, from the Figma file "[AI] Academy Redesign",
// page "Design system", frame ".Tonal palettes".
//
// Values are the swatch fills, not the hex labels printed on them: several labels
// were copied between rows and never updated (Orange 200 reads #BFDBFE, a blue;
// Secondary 7 reads #49454F, a grey; Error 900 repeats Success 900).
//
// Figma numbers Secondary and Neutral 0, 1 … 9, 9.5. They are mapped here to
// 50, 100 … 900, 950 so every family takes the same steps.
//
// These are plain ramps: they do not flip under [data-theme='dark'] the way
// frappe-ui's semantic `surface-*`, `ink-*` and `outline-*` colours do. Use them
// for brand accents and keep frappe-ui's semantic colours for text and surfaces.
//
// None of the names collide with frappe-ui's families (gray, blue, orange, red …),
// so Frappe's own components are unchanged until a page opts in.
//
// Open with the designer: Orange 200 has the same fill as 100, Neutral 0 the same
// as 1, and Neutral 5 the same as 4.

export const academyColors = {
	primary: {
		50: '#fff5ed',
		100: '#ffe8d4',
		200: '#ffe8d4',
		300: '#ffab70',
		400: '#ff7e37',
		500: '#ff580c',
		600: '#f03f06',
		700: '#c72c07',
		800: '#9e240e',
		900: '#7f210f',
		950: '#450d05',
	},
	secondary: {
		50: '#f2f7fc',
		100: '#e1ebf8',
		200: '#caddf3',
		300: '#a6c7ea',
		400: '#7ca9de',
		500: '#5d8cd4',
		600: '#4872c8',
		700: '#3f60b6',
		800: '#384f95',
		900: '#2f4171',
		950: '#222b49',
	},
	neutral: {
		50: '#e4e3e5',
		100: '#e4e3e5',
		200: '#c9c7cb',
		300: '#afacb2',
		400: '#79747e',
		500: '#79747e',
		600: '#615d65',
		700: '#49464c',
		800: '#302e32',
		900: '#181719',
		950: '#0c0c0d',
	},
	warning: {
		50: '#fff8e5',
		100: '#fff1cc',
		200: '#ffe399',
		300: '#ffd566',
		400: '#ffc733',
		500: '#ffb900',
		600: '#cc9400',
		700: '#996f00',
		800: '#664a00',
		900: '#332500',
		950: '#191200',
	},
	success: {
		50: '#e5f5f0',
		100: '#ccebe0',
		200: '#99d6c2',
		300: '#66c2a3',
		400: '#33ad85',
		500: '#009966',
		600: '#007a52',
		700: '#005c3d',
		800: '#003d29',
		900: '#001f14',
		950: '#000f0a',
	},
	error: {
		50: '#ffeaeb',
		100: '#ffd4d7',
		200: '#ffaaaf',
		300: '#ff7f86',
		400: '#ff555e',
		500: '#ff2a36',
		600: '#cc222b',
		700: '#991920',
		800: '#671116',
		900: '#33080b',
		950: '#190405',
	},
}
