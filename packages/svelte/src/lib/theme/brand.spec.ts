import { describe, expect, it } from 'vitest';
import { brandStyle, normalizeHex, readableOn } from './brand';

describe('brand', () => {
	it('normalises short and long hex colours and rejects the rest', () => {
		expect(normalizeHex('#ABC')).toBe('#aabbcc');
		expect(normalizeHex(' #0A84FF ')).toBe('#0a84ff');
		expect(normalizeHex('red')).toBeNull();
		expect(normalizeHex('#12345')).toBeNull();
		expect(normalizeHex('url(javascript:alert(1))')).toBeNull();
	});

	it('picks a readable foreground', () => {
		expect(readableOn('#ffffff')).toBe('#0b1020');
		expect(readableOn('#000000')).toBe('#f8fafc');
		expect(readableOn('#0a84ff')).toBe('#0b1020');
		expect(readableOn('#1e3a8a')).toBe('#f8fafc');
	});

	it('produces CSS variables only for a valid primary colour', () => {
		expect(brandStyle({ primary: '#1e3a8a' })).toBe(
			'--miral-primary:#1e3a8a;--miral-primary-foreground:#f8fafc;--miral-ring:#1e3a8a;'
		);
		expect(brandStyle({ primary: 'not-a-colour' })).toBe('');
		expect(brandStyle({})).toBe('');
	});
});
