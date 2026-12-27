// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Node unit tests for tiny_logiclab/embed.
 *
 * @module     tiny_logiclab/tests/embed.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {escapeHtmlAttr, buildEmbedHtml, parseEmbedAttributes} from '../amd/src/embed.js';

const circuit = {schema: 'logiclab-v1', nodes: [{id: 'a', type: 'INPUT', label: 'A <"x"> & \'y\''}], wires: []};

test('escapeHtmlAttr escapes all 5 HTML special characters', () => {
    assert.equal(escapeHtmlAttr(`& < > " '`), '&amp; &lt; &gt; &quot; &#39;');
});

test('buildEmbedHtml rejects anything that is not a logiclab-v1 circuit', () => {
    assert.deepEqual(buildEmbedHtml(null), {ok: false, error: 'invalid_circuit'});
    assert.deepEqual(buildEmbedHtml({}), {ok: false, error: 'invalid_circuit'});
    assert.deepEqual(buildEmbedHtml({schema: 'x', nodes: [], wires: []}), {ok: false, error: 'invalid_circuit'});
});

test('buildEmbedHtml enforces the size limit', () => {
    const res = buildEmbedHtml(circuit, {maxBytes: 20});
    assert.equal(res.ok, false);
    assert.equal(res.error, 'too_large');
    assert.ok(res.sizeBytes > 20);
});

test('buildEmbedHtml marks mode and analyzer and escapes the circuit and the placeholder', () => {
    const res = buildEmbedHtml(circuit, {readOnly: true, analyzer: false, placeholderText: 'LogicLab <1> & "ok"'});
    assert.equal(res.ok, true);
    assert.match(res.html, /data-logiclab="1"/);
    assert.match(res.html, /data-mode="readonly"/);
    assert.match(res.html, /data-analyzer="0"/);
    assert.ok(!res.html.includes('<"x">'));
    assert.ok(res.html.includes('&lt;1&gt; &amp; &quot;ok&quot;'));
    assert.equal(buildEmbedHtml(circuit).html.includes('data-mode="sandbox"'), true);
});

test('parseEmbedAttributes round-trips the circuit written by buildEmbedHtml', () => {
    const html = buildEmbedHtml(circuit, {readOnly: true, showPresets: true}).html;
    const attr = (name) => {
        const m = html.match(new RegExp(name + '="([^"]*)"'));
        return m ? m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'")
            .replace(/&amp;/g, '&') : null;
    };
    const parsed = parseEmbedAttributes(attr('data-circuit'), attr('data-mode'), attr('data-analyzer'), attr('data-presets'));
    assert.deepEqual(parsed.circuit, circuit);
    assert.equal(parsed.readOnly, true);
    assert.equal(parsed.analyzer, true);
    assert.equal(parsed.showPresets, true);
});

test('parseEmbedAttributes tolerates bad input', () => {
    assert.deepEqual(parseEmbedAttributes('{bad json', 'sandbox'), {
        circuit: null, readOnly: false, analyzer: true, showPresets: false,
    });
    assert.deepEqual(parseEmbedAttributes(null, 'readonly', '0'), {
        circuit: null, readOnly: true, analyzer: false, showPresets: false,
    });
    assert.deepEqual(parseEmbedAttributes('{"schema":"other"}', null), {
        circuit: null, readOnly: false, analyzer: true, showPresets: false,
    });
});
