import { describe, expect, it } from 'vitest';
import { applyMove, isPossible, moveTo, placesOf, step, type Branch } from './tree-moves';

type Node = Branch<Node>;

/** drinks(hot(tea, coffee), cold()), food(cake), note */
const items: Node[] = [
	{
		id: 'drinks',
		children: [
			{ id: 'hot', children: [{ id: 'tea' }, { id: 'coffee' }] },
			{ id: 'cold', children: [] }
		]
	},
	{ id: 'food', children: [{ id: 'cake' }] },
	{ id: 'note' }
];
const places = placesOf(items);
const draw = (nodes: Node[]): string =>
	nodes.map((n) => (n.children ? `${n.id}(${draw(n.children)})` : n.id)).join(' ');

describe('applyMove', () => {
	it('moves within its siblings, into a branch and to the top', () => {
		expect(draw(applyMove(items, { id: 'tea', parent: 'hot', index: 1 }))).toBe(
			'drinks(hot(coffee tea) cold()) food(cake) note'
		);
		expect(draw(applyMove(items, { id: 'hot', parent: 'food', index: 1 }))).toBe(
			'drinks(cold()) food(cake hot(tea coffee)) note'
		);
		expect(draw(applyMove(items, { id: 'cake', parent: null, index: 0 }))).toBe(
			'cake drinks(hot(tea coffee) cold()) food() note'
		);
	});

	it('leaves what it does not touch as it was', () => {
		const next = applyMove(items, { id: 'tea', parent: 'cold', index: 0 });
		expect(next[1]).toBe(items[1]);
	});
});

describe('isPossible', () => {
	it('refuses an item inside itself, a holder that holds nothing, and a move to where it is', () => {
		expect(isPossible(places, { id: 'drinks', parent: 'hot', index: 0 })).toBe(false);
		expect(isPossible(places, { id: 'drinks', parent: 'drinks', index: 0 })).toBe(false);
		expect(isPossible(places, { id: 'tea', parent: 'note', index: 0 })).toBe(false);
		expect(isPossible(places, { id: 'tea', parent: 'hot', index: 0 })).toBe(false);
		expect(isPossible(places, { id: 'tea', parent: 'cold', index: 0 })).toBe(true);
	});
});

describe('moveTo', () => {
	it('lands before, after and in what is pointed at', () => {
		expect(moveTo(places, 'note', 'food', 'before')).toEqual({
			id: 'note',
			parent: null,
			index: 1
		});
		expect(moveTo(places, 'drinks', 'food', 'after')).toEqual({
			id: 'drinks',
			parent: null,
			index: 1
		});
		expect(moveTo(places, 'note', 'hot', 'into')).toEqual({ id: 'note', parent: 'hot', index: 2 });
	});

	it('is the first in an open branch below its line', () => {
		expect(moveTo(places, 'note', 'food', 'after', { open: true })).toEqual({
			id: 'note',
			parent: 'food',
			index: 0
		});
	});

	it('leaves the branch when the pointer is further left', () => {
		expect(moveTo(places, 'note', 'cake', 'after', { level: 2 })?.parent).toBe('food');
		expect(moveTo(places, 'note', 'cake', 'after', { level: 1 })).toEqual({
			id: 'note',
			parent: null,
			index: 2
		});
		expect(moveTo(places, 'note', 'tea', 'after', { level: 1 })?.parent).toBe('hot');
	});
});

describe('step', () => {
	it('moves past a neighbour, in and out', () => {
		expect(step(places, 'tea', 'down')).toEqual({ id: 'tea', parent: 'hot', index: 1 });
		expect(step(places, 'tea', 'up')).toBeUndefined();
		expect(step(places, 'cold', 'in')).toEqual({ id: 'cold', parent: 'hot', index: 2 });
		expect(step(places, 'cold', 'out')).toEqual({ id: 'cold', parent: null, index: 1 });
		expect(step(places, 'note', 'out')).toBeUndefined();
	});
});
