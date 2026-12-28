/** Round axis steps (1, 2, 2.5 or 5 times a power of ten) that hold every value and zero. */
export function ticksFor(values: number[], wanted = 4): number[] {
	const low = Math.min(0, ...values);
	const high = Math.max(0, ...values);
	if (low === high) return [0, 1];
	const rough = (high - low) / wanted;
	const power = 10 ** Math.floor(Math.log10(rough));
	// Whole values are counted things: half an order is not a step.
	const whole = values.every(Number.isInteger);
	const fits = (step: number) => step >= rough && (!whole || Number.isInteger(step));
	const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find(fits) ?? Math.max(1, power * 10);
	const first = Math.floor(low / step);
	const count = Math.ceil(high / step) - first;
	// Rounded, because 3 * 0.1 is not 0.3 for a computer.
	return Array.from({ length: count + 1 }, (_, i) => Number(((first + i) * step).toPrecision(12)));
}
