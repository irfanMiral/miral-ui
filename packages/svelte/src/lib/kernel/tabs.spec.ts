import { describe, expect, it } from 'vitest';
import {
	MAX_TABS,
	activate,
	close,
	closeAll,
	closeOthers,
	closeToRight,
	emptyTabs,
	MIN_RATIO,
	isSplit,
	keep,
	setRatio,
	move,
	moveToGroup,
	split,
	tabsOf,
	unsplit,
	navigate,
	neighbour,
	open,
	pin,
	reopen,
	restore,
	retitle,
	safeUrl,
	serialize,
	snapshot,
	type TabsState
} from './tabs';

const counter = () => {
	let n = 0;
	return () => `t${++n}`;
};

function strip(urls: string[], id = counter()): TabsState {
	return urls.reduce((s, u) => open(s, u, id), emptyTabs());
}
const urls = (s: TabsState) => s.tabs.map((t) => t.url);

describe('open', () => {
	it('opens a tab and makes it active', () => {
		const s = strip(['/a']);
		expect(s.tabs).toHaveLength(1);
		expect(s.active).toBe(s.tabs[0].id);
	});

	it('switches to the tab that already shows the URL', () => {
		const id = counter();
		const s = open(strip(['/a', '/b'], id), '/a', id);
		expect(s.tabs).toHaveLength(2);
		expect(s.active).toBe('t1');
	});

	it('opens a second tab for the same URL on request', () => {
		const id = counter();
		const s = open(strip(['/a'], id), '/a', id, { duplicate: true });
		expect(urls(s)).toEqual(['/a', '/a']);
	});

	it('keeps the current tab for a background open and places it beside the source', () => {
		const id = counter();
		const base = strip(['/a', '/b'], id);
		const s = open(base, '/c', id, { background: true, after: 't1' });
		expect(urls(s)).toEqual(['/a', '/c', '/b']);
		expect(s.active).toBe(base.active);
	});

	it('refuses addresses outside the app', () => {
		for (const bad of ['https://evil.test', '//evil.test', 'javascript:alert(1)', '/a\\b', '']) {
			expect(safeUrl(bad)).toBeNull();
			expect(open(emptyTabs(), bad, counter())).toEqual(emptyTabs());
		}
	});

	it('drops the oldest unpinned background tab when the strip is full', () => {
		const id = counter();
		let s = strip(
			Array.from({ length: MAX_TABS }, (_, i) => `/p${i}`),
			id
		);
		s = pin(s, 't1', true);
		s = open(s, '/extra', id);
		expect(s.tabs).toHaveLength(MAX_TABS);
		expect(s.tabs[0].id).toBe('t1');
		expect(urls(s)).not.toContain('/p1');
		expect(urls(s)).toContain('/extra');
	});
});

describe('navigate', () => {
	it('opens the first tab when none exists', () => {
		const s = navigate(emptyTabs(), '/x', 'X', counter());
		expect(s.tabs[0]).toMatchObject({ url: '/x', title: 'X' });
	});

	it('moves the active tab', () => {
		const id = counter();
		expect(urls(navigate(strip(['/a', '/b'], id), '/c', 'C', id))).toEqual(['/a', '/c']);
	});

	it('shows the tab of a page that is already open instead of a second one', () => {
		const id = counter();
		const s = navigate(strip(['/a', '/b'], id), '/a', 'A', id);
		expect(urls(s)).toEqual(['/a', '/b']);
		expect(s.active).toBe('t1');
	});

	it('keeps the name the page gave its tab when the same address is reached', () => {
		const id = counter();
		const named = retitle(strip(['/orders/1'], id), 't1', 'ORD-1');
		expect(navigate(named, '/orders/1', 'Orders', id).tabs[0].title).toBe('ORD-1');
	});

	it('changes nothing for a title that is the same, or of a record without a tab', () => {
		const state = retitle(strip(['/orders/1'], counter()), 't1', 'ORD-1');
		expect(retitle(state, 't1', 'ORD-1')).toBe(state);
		expect(retitle(state, 'peek:/orders/2', 'ORD-2')).toBe(state);
	});
});

describe('close', () => {
	it('activates the tab that slides into the gap, else the previous one', () => {
		// Tabs without an opener.
		const tabs = ['t1', 't2', 't3'].map((id, i) => ({ id, url: `/${'abc'[i]}` }));
		let s = restore(JSON.stringify({ tabs, active: 't2' }));
		s = close(s, 't2');
		expect(s.active).toBe('t3');
		s = close(s, 't3');
		expect(s.active).toBe('t1');
		s = close(s, 't1');
		expect(s.active).toBe('');
		expect(s.tabs).toEqual([]);
	});

	it('goes back to the tab a closed tab was opened from', () => {
		const id = counter();
		// /list (t1), /other (t2), then /detail opened from /list sits right after it (t3).
		let s = strip(['/list', '/other'], id);
		s = open(activate(s, 't1'), '/detail', id, { after: 't1' });
		expect(urls(s)).toEqual(['/list', '/detail', '/other']);
		expect(s.active).toBe('t3');
		s = close(s, 't3');
		expect(s.active).toBe('t1');
	});

	it('falls back to a neighbour when the opener is already closed', () => {
		const id = counter();
		let s = open(strip(['/list', '/other'], id), '/detail', id, { after: 't1' });
		s = close(s, 't1');
		s = close(s, 't3');
		expect(s.active).toBe('t2');
	});

	it('keeps pinned tabs when closing others or those to the right', () => {
		const id = counter();
		let s = pin(strip(['/a', '/b', '/c', '/d'], id), 't3', true);
		expect(urls(s)).toEqual(['/c', '/a', '/b', '/d']);
		expect(urls(closeOthers(s, 't2'))).toEqual(['/c', '/b']);
		expect(urls(closeAll(s, 't2'))).toEqual(['/c']);
		s = activate(s, 't1');
		expect(urls(closeToRight(s, 't1'))).toEqual(['/c', '/a']);
	});

	it('leaves the other half of a split alone when closing many', () => {
		const id = counter();
		const s = split(strip(['/a', '/b', '/c', '/d'], id), 't4', 'row');
		expect(urls(closeOthers(s, 't1'))).toEqual(['/a', '/d']);
		expect(urls(closeAll(s, 't1'))).toEqual(['/d']);
		expect(urls(closeToRight(s, 't2'))).toEqual(['/a', '/b', '/d']);
	});

	it('reopens the last closed tab, newest first', () => {
		const id = counter();
		let s = strip(['/a', '/b'], id);
		s = close(close(s, 't1'), 't2');
		s = reopen(s, id);
		expect(urls(s)).toEqual(['/b']);
		s = reopen(s, id);
		expect(urls(s)).toEqual(['/b', '/a']);
		expect(reopen(s, id)).toEqual(s);
	});
});

describe('order', () => {
	it('moves a tab but not across the pinned boundary', () => {
		const id = counter();
		let s = pin(strip(['/a', '/b', '/c'], id), 't1', true);
		expect(urls(move(s, 't3', 0))).toEqual(['/a', '/c', '/b']);
		expect(urls(move(s, 't1', 2))).toEqual(['/a', '/b', '/c']);
		s = move(s, 't3', 1);
		expect(urls(s)).toEqual(['/a', '/c', '/b']);
	});

	it('cycles to the next and previous tab with wrap-around', () => {
		const s = activate(strip(['/a', '/b', '/c'], counter()), 't3');
		expect(neighbour(s, 1)).toBe('t1');
		expect(neighbour(s, -1)).toBe('t2');
		expect(neighbour(emptyTabs(), 1)).toBe('');
	});
});

describe('storage', () => {
	it('round trips tabs and the active one, without the closed list', () => {
		const id = counter();
		const s = close(pin(strip(['/a', '/b', '/c'], id), 't2', true), 't3');
		const back = restore(serialize(s));
		expect(back.tabs).toEqual(s.tabs);
		expect(back.active).toBe(s.active);
		expect(back.closed).toEqual([]);
	});

	it('survives garbage and tampering', () => {
		expect(restore(null)).toEqual(emptyTabs());
		expect(restore('not json')).toEqual(emptyTabs());
		expect(restore('[]')).toEqual(emptyTabs());
		const raw = JSON.stringify({
			active: 'zzz',
			tabs: [
				{ id: 'a', url: 'https://evil.test', title: 'x' },
				{ id: 'b', url: '/ok', title: 5, pinned: 'yes' },
				{ id: 'b', url: '/dup' },
				{ url: '/noid' }
			]
		});
		const s = restore(raw);
		expect(s.tabs).toEqual([
			{ id: 'b', url: '/ok', title: '/ok', pinned: false, opener: '', group: 0 }
		]);
		expect(s.active).toBe('b');
	});

	it('keeps a split across reloads and drops a second group nobody is in', () => {
		const s = split(strip(['/a', '/b']), 't2', 'column');
		const back = restore(serialize(s));
		expect(back.tabs.map((t) => t.group)).toEqual([0, 1]);
		expect(back.orientation).toBe('column');
		const bad = restore(
			JSON.stringify({ tabs: [{ id: 'x', url: '/x', group: 1 }], visible: ['q', 'x'] })
		);
		expect(bad.tabs[0].group).toBe(0);
		expect(bad.visible).toEqual(['x', '']);
	});
});

describe('groups', () => {
	it('splits a tab into a second group and focuses it', () => {
		const s = split(strip(['/a', '/b', '/c']), 't2', 'row');
		expect(tabsOf(s, 0).map((t) => t.url)).toEqual(['/a', '/c']);
		expect(tabsOf(s, 1).map((t) => t.url)).toEqual(['/b']);
		expect(s.active).toBe('t2');
		expect(s.visible).toEqual(['t3', 't2']);
	});

	it('does not split the only tab', () => {
		const s = strip(['/a']);
		expect(split(s, 't1', 'row')).toBe(s);
	});

	it('folds back to one group when the second one empties', () => {
		const s = close(split(strip(['/a', '/b']), 't2', 'row'), 't2');
		expect(isSplit(s)).toBe(false);
		expect(s.active).toBe('t1');
	});

	it('moves the other group over when the first one empties', () => {
		const s = close(split(strip(['/a', '/b']), 't2', 'row'), 't1');
		expect(s.tabs.map((t) => t.group)).toEqual([0]);
		expect(s.active).toBe('t2');
	});

	it('closing the focused tab stays inside its group', () => {
		const s = split(split(strip(['/a', '/b', '/c', '/d']), 't3', 'row'), 't4', 'row');
		expect(tabsOf(s, 1).map((t) => t.id)).toEqual(['t3', 't4']);
		expect(close(s, 't4').active).toBe('t3');
	});

	it('new tabs open in the group of the tab they came from', () => {
		const s = split(strip(['/a', '/b']), 't2', 'row');
		const id = counter();
		const next = open(s, '/c', () => `n${id()}`, { after: 't2' });
		expect(next.tabs.find((t) => t.url === '/c')?.group).toBe(1);
	});

	it('moves a tab before another one, across groups', () => {
		let s = split(strip(['/a', '/b', '/c']), 't2', 'row');
		s = moveToGroup(s, 't3', 1, 't2');
		expect(tabsOf(s, 1).map((t) => t.id)).toEqual(['t3', 't2']);
		expect(s.active).toBe('t3');
	});

	it('reorders inside a group by its own index', () => {
		let s = split(strip(['/a', '/b', '/c', '/d']), 't3', 'row');
		s = moveToGroup(s, 't4', 1);
		expect(tabsOf(move(s, 't4', 0), 1).map((t) => t.id)).toEqual(['t4', 't3']);
	});

	it('cycles tabs only inside the focused group', () => {
		const s = split(strip(['/a', '/b', '/c']), 't2', 'row');
		expect(neighbour(activate(s, 't1'), 1)).toBe('t3');
		expect(neighbour(s, 1)).toBe('t2');
	});

	it('keeps the divider inside its limits and across reloads', () => {
		const s = split(strip(['/a', '/b']), 't2', 'row');
		expect(setRatio(s, 0.01).ratio).toBe(MIN_RATIO);
		expect(setRatio(s, 2).ratio).toBe(1 - MIN_RATIO);
		expect(setRatio(s, Number.NaN)).toBe(s);
		expect(restore(serialize(setRatio(s, 0.3))).ratio).toBe(0.3);
		expect(restore(JSON.stringify({ tabs: [], ratio: 'x' })).ratio).toBe(0.5);
	});

	it('unsplit puts everything in one group', () => {
		expect(isSplit(unsplit(split(strip(['/a', '/b']), 't2', 'row')))).toBe(false);
	});
});

describe('snapshot', () => {
	it('draws the same strip, and drops the last tabs when the cookie has no room', () => {
		const all = split(pin(strip(['/a', '/b', '/ü']), 't1', true), 't3', 'column');
		const drawn = restore(snapshot(all, 3000));
		const seen = ({ tabs, visible, orientation }: TabsState) => ({
			tabs: tabs.map(({ url, pinned, group }) => [url, pinned, group]),
			visible,
			orientation
		});
		expect(seen(drawn)).toEqual(seen(all));
		const short = snapshot(strip(Array.from({ length: 20 }, (_, i) => `/page-${i}`)), 1000);
		expect(encodeURIComponent(short).length).toBeLessThanOrEqual(1000);
		expect(urls(restore(short))[0]).toBe('/page-0');
	});
});

describe('a tab to look at', () => {
	const ids = () => {
		let n = 0;
		return () => `p${++n}`;
	};
	const urls = (s: ReturnType<typeof emptyTabs>) => s.tabs.map((t) => t.url);

	it('gives its place to the next one, and a kept tab does not', () => {
		const id = ids();
		let s = open(emptyTabs(), '/home', id);
		s = open(s, '/a', id, { preview: true });
		s = open(s, '/b', id, { preview: true });
		expect(urls(s)).toEqual(['/home', '/b']);
		s = open(keep(s, s.active), '/c', id, { preview: true });
		expect(urls(s)).toEqual(['/home', '/b', '/c']);
		expect(s.tabs.map((t) => !!t.preview)).toEqual([false, false, true]);
	});

	it('goes back to where the first one came from when it closes', () => {
		const id = ids();
		let s = open(open(emptyTabs(), '/home', id), '/other', id);
		s = activate(s, 'p1');
		s = open(s, '/a', id, { preview: true });
		s = open(s, '/b', id, { preview: true });
		expect(close(s, s.active).active).toBe('p1');
	});

	it('stays one after a reload, and is kept when it is pinned or moved', () => {
		const id = ids();
		const s = open(open(emptyTabs(), '/home', id), '/a', id, { preview: true });
		expect(restore(serialize(s)).tabs[1].preview).toBe(true);
		expect(restore(snapshot(s, 3000)).tabs[1].preview).toBe(true);
		expect(pin(s, 'p2', true).tabs.some((t) => t.preview)).toBe(false);
		expect(move(s, 'p2', 0).tabs.some((t) => t.preview)).toBe(false);
	});
});
