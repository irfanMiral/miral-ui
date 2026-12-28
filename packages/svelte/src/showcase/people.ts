import { localPage, type ListPage, type ListQuery, type RowMove } from '../lib';

export interface Business {
	id: string;
	name: string;
	plan: string;
	city: string;
	status: 'active' | 'trial' | 'suspended';
	monthly: string;
	owner: string;
	phone: string;
	since: string;
}

const owners = ['Ada Martin', 'Jonas Weber', 'Maya Costa', 'Elif Kaya', 'Tom Baker'];

const names = [
	'Northwind Cafe',
	'Blue Rental',
	'Harbour Hotel',
	'Riverside Books',
	'Atlas Tools',
	'Oak Street Market'
];
export const cities = ['Lisbon', 'Hamburg', 'Vienna', 'Utrecht'];
const states = ['active', 'active', 'trial', 'suspended'] as const;

/** Made-up records, enough for two pages. */
export const businesses: Business[] = Array.from({ length: 34 }, (_, i) => ({
	id: String(i + 1),
	name:
		i < names.length ? names[i] : `${names[i % names.length]} ${Math.floor(i / names.length) + 1}`,
	plan: i % 3 ? 'Pro' : 'Basic',
	city: cities[i % cities.length],
	status: states[i % states.length],
	monthly: i % 3 ? '€899.00' : '€299.00',
	owner: owners[i % owners.length],
	phone: `+1 212 555 01${String(i + 10)}`,
	since: `2026-${String((i % 12) + 1).padStart(2, '0')}-14`
}));

export function store(changed: Business) {
	const at = businesses.findIndex((b) => b.id === changed.id);
	businesses[at] = changed;
}

/** "899" or "899,5" as "€899.50". */
export function amount(text: string) {
	const value = Number(text.trim().replace(',', '.'));
	if (text.trim() === '' || !(value >= 0)) return undefined;
	return `€${value.toFixed(2)}`;
}

/** Puts a business at another place, counted without itself. */
export function move({ id, index }: RowMove) {
	const [one] = businesses.splice(
		businesses.findIndex((b) => b.id === id),
		1
	);
	businesses.splice(index, 0, one);
}

/** Answers a list the way an API would: search and filter. The list pages these few itself. */
export function find(query: ListQuery): ListPage<Business> {
	return localPage(
		businesses,
		{ ...query, page: 1, limit: businesses.length },
		{
			text: (b) => b.name,
			filters: {
				status: (b) => b.status,
				city: (b) => b.city,
				plan: (b) => b.plan,
				monthly: (b) => b.monthly.slice(1),
				since: (b) => b.since,
				unpaid: (b) => (b.status === 'suspended' ? '1' : '')
			}
		}
	);
}
