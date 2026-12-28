import { describe, expect, it } from 'vitest';
import { savedShare, savedWindow, windowKeys } from './window';

describe('savedWindow', () => {
	it('reads the parts of its own app from the request', () => {
		const { panel } = windowKeys('admin');
		const cookie = `${panel}.guest=${encodeURIComponent('{"open":true}')}; ${windowKeys('till').tabs}.guest=x`;
		const saved = savedWindow('admin', new Headers({ cookie }));
		expect(saved).toMatchObject({ panel: '{"open":true}', tabs: undefined, phone: false });
	});

	it('knows a phone, and survives a cookie that is not ours', () => {
		const headers = new Headers({
			cookie: `${windowKeys('admin').bars}.guest=%E0%A4%A`,
			'user-agent': 'Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Safari/537.36'
		});
		expect(savedWindow('admin', headers)).toMatchObject({ bars: undefined, phone: true });
	});
});

describe('savedShare', () => {
	it('gives the share of one panel, 0 when folded, and nothing for a damaged value', () => {
		const raw = '{"sidebar,main":[0,100]}';
		expect(savedShare(raw, 'sidebar,main', 0)).toBe(0);
		expect(savedShare(raw, 'editors,panel', 0)).toBeUndefined();
		expect(savedShare('{"sidebar,main":["1px;color:red",9]}', 'sidebar,main', 0)).toBeUndefined();
		expect(savedShare('null', 'sidebar,main', 0)).toBeUndefined();
		expect(savedShare('{', 'sidebar,main', 0)).toBeUndefined();
	});
});
