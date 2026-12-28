import { afterEach, describe, expect, it } from 'vitest';
import { PERSON } from './person';

// A page of its own each time: whose it is gets decided once, when it loads.
const load = (page: string) =>
	import(/* @vite-ignore */ `./person.ts?${page}`) as Promise<typeof import('./person')>;

const signedIn = (id: string) => (document.cookie = `${PERSON}=${id}; path=/`);
const signedOut = () => (document.cookie = `${PERSON}=; path=/; max-age=0`);

describe('whose page it is', () => {
	afterEach(signedOut);

	it('a guest who signs in keeps the page', async () => {
		signedOut();
		const person = await load('guest');
		signedIn('ada');
		expect(person.welcomePerson()).toBe(true);
		expect(person.owned('tabs')).toBe('tabs.ada');
	});

	it('a page of one person never becomes the page of another', async () => {
		signedIn('ada');
		const person = await load('ada');
		signedIn('bob');
		expect(person.welcomePerson()).toBe(false);
		expect(person.owned('tabs')).toBe('tabs.ada');
	});
});
