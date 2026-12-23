import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slashFractions as f } from './inline-frac.mjs';

test('simple fractions become slashes', () => {
	assert.equal(f('\\frac{1}{2} + x'), '{1}/{2} + x');
	assert.equal(f('\\tfrac12'), '{1}/{2}');
	assert.equal(f('1 - \\frac{1}{|\\mathcal H|}'), '1 - {1}/{|\\mathcal H|}');
	assert.equal(f('2^{-\\frac{n}{2}}'), '2^{-{n}/{2}}');
	assert.equal(f('\\frac{1}{2}\\cdot\\frac{1}{2}'), '{1}/{2}\\cdot{1}/{2}');
});

test('juxtaposed fractions get parentheses', () => {
	assert.equal(f('\\frac12(\\frac12+\\varepsilon)'), '\\left({1}/{2}\\right)({1}/{2}+\\varepsilon)');
	assert.equal(f('2\\frac{1}{x}'), '2\\left({1}/{x}\\right)');
	assert.equal(f('\\frac1p \\cdot 2^{\\ell/2}'), '{1}/{p} \\cdot 2^{\\ell/2}');
});

test('compound parts and dfrac are kept', () => {
	assert.equal(f('\\frac{a+b}{2}'), '\\frac{a+b}{2}');
	assert.equal(f('\\dfrac{3x_1^2 + a}{2y_1}'), '\\dfrac{3x_1^2 + a}{2y_1}');
	assert.equal(f('\\frac{1}{\\frac{1}{2}}'), '\\frac{1}{\\frac{1}{2}}');
});
