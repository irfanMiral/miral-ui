import type { Component } from 'svelte';

/** One area of a `HubView`: what it is about and the pages in it. */
export interface HubArea {
	id: string;
	label: string;
	icon: Component<{ class?: string; 'aria-hidden'?: 'true' }>;
	/** What people come here for, in a few words. */
	hint?: string;
	parts: {
		href: string;
		label: string;
		/** What stands on the page, like the names of its fields: the search finds the page by them. */
		words?: string[];
	}[];
}

export interface HubHit {
	href: string;
	label: string;
	/** The word on the page that was looked for, when its name does not say it. */
	word?: string;
}

export const plain = (text: string) =>
	text.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');

/** The areas with what is left of them after a search. Every word typed has to be found, in the name
 *  of the page or its area or in one thing that stands on the page. */
export function searchHub(areas: HubArea[], search: string): (HubArea & { hits: HubHit[] })[] {
	const wanted = plain(search).split(/\s+/).filter(Boolean);
	const has = (text: string) => {
		const own = plain(text);
		return wanted.every((word) => own.includes(word));
	};
	return areas
		.map((area) => ({
			...area,
			hits: area.parts.flatMap(({ href, label, words = [] }): HubHit[] => {
				if (has(`${area.label} ${label}`)) return [{ href, label }];
				const word = words.find((one) => has(`${label} ${one}`));
				return word === undefined ? [] : [{ href, label, word }];
			})
		}))
		.filter((area) => area.hits.length > 0);
}
