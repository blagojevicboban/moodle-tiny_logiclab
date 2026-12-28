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
 * Pure embed HTML builder and parser for tiny_logiclab.
 *
 * @module     tiny_logiclab/embed
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Maximum serialized circuit JSON size in bytes (64 KB, because it is stored in the text of the page). */
export const MAX_CIRCUIT_BYTES = 64 * 1024;

/**
 * Escape a string for safe inclusion inside an HTML attribute value or text node.
 *
 * @param {string} value
 * @returns {string}
 */
export function escapeHtmlAttr(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Is this a logiclab-v1 circuit (shape only; the viewer validates it fully)?
 *
 * @param {*} circuit
 * @returns {boolean}
 */
function isCircuit(circuit) {
    return Boolean(circuit) && typeof circuit === 'object' && circuit.schema === 'logiclab-v1' &&
        Array.isArray(circuit.nodes) && Array.isArray(circuit.wires);
}

/**
 * Build the LogicLab embed HTML markup from a circuit object.
 *
 * @param {Object} circuit logiclab-v1 circuit
 * @param {Object} [options]
 * @param {boolean} [options.readOnly=false] students can only operate the switches
 * @param {boolean} [options.analyzer=true] show the truth table and expressions
 * @param {boolean} [options.showPresets=false] show the exercise menu to students
 * @param {string} [options.preset=''] id of the exercise, when the circuit is that exercise unchanged; the embed then
 *     names the exercise instead of holding a copy of the circuit
 * @param {string} [options.placeholderText=''] localised placeholder text
 * @param {number} [options.maxBytes=MAX_CIRCUIT_BYTES]
 * @returns {{ok: boolean, html?: string, error?: string, sizeBytes?: number}}
 */
export function buildEmbedHtml(circuit, options = {}) {
    if (!isCircuit(circuit)) {
        return {ok: false, error: 'invalid_circuit'};
    }
    const serialized = JSON.stringify(circuit);
    const maxBytes = options.maxBytes ?? MAX_CIRCUIT_BYTES;
    const sizeBytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(serialized).length : serialized.length;
    if (sizeBytes > maxBytes) {
        return {ok: false, error: 'too_large', sizeBytes};
    }
    const mode = options.readOnly ? 'readonly' : 'sandbox';
    const analyzer = options.analyzer === false ? '0' : '1';
    let presetsAttr = options.showPresets ? ' data-presets="1"' : '';
    let source = `data-circuit="${escapeHtmlAttr(serialized)}"`;
    if (options.preset) {
        // Without data-presets the viewer shows the menu for an embed that names an exercise.
        presetsAttr = ` data-presets="${options.showPresets ? '1' : '0'}"`;
        source = `data-preset="${escapeHtmlAttr(options.preset)}"`;
    }
    const label = escapeHtmlAttr(options.placeholderText || `LogicLab (${circuit.nodes.length})`);
    const html = `<div class="logiclab-embed" data-logiclab="1" data-mode="${mode}" data-analyzer="${analyzer}"`
        + `${presetsAttr} ${source}><p>${label}</p></div>`;
    return {ok: true, html, sizeBytes};
}

/**
 * Read the circuit and the options of an existing embed element.
 *
 * @param {string|null} rawCircuit value of data-circuit
 * @param {string|null} rawMode value of data-mode
 * @param {string|null} rawAnalyzer value of data-analyzer
 * @param {string|null} [rawPresets=null] value of data-presets
 * @param {string|null} [rawPreset=null] value of data-preset
 * @returns {{circuit: (Object|null), preset: string, readOnly: boolean, analyzer: boolean, showPresets: boolean}}
 */
export function parseEmbedAttributes(rawCircuit, rawMode, rawAnalyzer = null, rawPresets = null, rawPreset = null) {
    const readOnly = rawMode === 'readonly';
    const analyzer = rawAnalyzer !== '0';
    // The same rule as in the viewer of filter_logiclab.
    const showPresets = rawPresets === '1' || (rawPresets !== '0' && !rawCircuit && Boolean(rawPreset));
    const preset = rawPreset || '';
    if (!rawCircuit || typeof rawCircuit !== 'string') {
        return {circuit: null, preset, readOnly, analyzer, showPresets};
    }
    try {
        const parsed = JSON.parse(rawCircuit);
        return {circuit: isCircuit(parsed) ? parsed : null, preset, readOnly, analyzer, showPresets};
    } catch (e) {
        return {circuit: null, preset, readOnly, analyzer, showPresets};
    }
}
