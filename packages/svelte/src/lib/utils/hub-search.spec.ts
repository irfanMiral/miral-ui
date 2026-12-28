import { describe, expect, it } from 'vitest';
import { SearchIcon } from '@lucide/svelte';
import { searchHub } from './hub-search';

const areas = [
	{
		id: 'business',
		label: 'Business',
		icon: SearchIcon,
		parts: [
			{ href: '/company', label: 'Company details', words: ['Vergi dairesi', 'Website'] },
			{ href: '/contacts', label: 'Contacts' }
		]
	},
	{ id: 'till', label: 'Kasa', icon: SearchIcon, parts: [{ href: '/till', label: 'Yazıcı' }] }
];
const found = (text: string) => searchHub(areas, text).flatMap((area) => area.hits);

describe('searchHub', () => {
	it('keeps everything without a search', () => {
		expect(found(' ')).toHaveLength(3);
	});

	it('finds a page by its name or the name of its area', () => {
		expect(found('contact')).toEqual([{ href: '/contacts', label: 'Contacts' }]);
		expect(found('business')).toHaveLength(2);
	});

	it('finds a page by what stands on it, and says what that was', () => {
		expect(found('vergi')).toEqual([
			{ href: '/company', label: 'Company details', word: 'Vergi dairesi' }
		]);
	});

	it('does not care about case, accents or the dotless i', () => {
		expect(found('YAZICI')).toHaveLength(1);
		expect(found('yazici')).toHaveLength(1);
	});

	it('leaves out areas with nothing found', () => {
		expect(searchHub(areas, 'zzz')).toEqual([]);
	});
});
