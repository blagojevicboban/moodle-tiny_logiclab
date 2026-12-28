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
 * Modal UI controller for inserting and editing LogicLab circuits in TinyMCE.
 *
 * @module     tiny_logiclab/ui
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import ModalSaveCancel from 'core/modal_save_cancel';
import ModalEvents from 'core/modal_events';
import Templates from 'core/templates';
import {getString} from 'core/str';
import {load as loadWorkspaceStrings} from 'filter_logiclab/ui/langload';
import {component} from './common';
import {MAX_CIRCUIT_BYTES, buildEmbedHtml, parseEmbedAttributes} from './embed';

/**
 * Show an error message inside the modal body.
 *
 * @param {HTMLElement} bodyEl
 * @param {string} message
 */
function showError(bodyEl, message) {
    const alert = bodyEl.querySelector('.tiny-logiclab-error');
    if (alert) {
        alert.textContent = message;
        alert.classList.remove('d-none');
    }
}

/**
 * Open the LogicLab modal to insert a new circuit or edit an existing embed.
 *
 * @param {Object} editor TinyMCE editor instance
 * @param {Element|null} [existingNode=null] existing .logiclab-embed node when editing
 * @returns {Promise<void>}
 */
export async function openDialog(editor, existingNode = null) {
    const existing = existingNode
        ? parseEmbedAttributes(existingNode.getAttribute('data-circuit'), existingNode.getAttribute('data-mode'),
            existingNode.getAttribute('data-analyzer'), existingNode.getAttribute('data-presets'),
            existingNode.getAttribute('data-preset'))
        : {circuit: null, preset: '', readOnly: false, analyzer: true, showPresets: false};
    const isEditing = Boolean(existingNode && (existing.circuit || existing.preset));
    const maxKb = Math.round(MAX_CIRCUIT_BYTES / 1024);

    const [
        title, saveLabel, readonlyLabel, analyzerLabel, presetsLabel, workspaceAria, mountFailedText, tooLargeText,
    ] = await Promise.all([
        getString('dialogtitle', component),
        getString(isEditing ? 'update' : 'insert', component),
        getString('readonly', component),
        getString('analyzerlabel', component),
        getString('presetslabel', component),
        getString('workspacearia', component),
        getString('mountfailed', component),
        getString('circuittoolarge', component, maxKb),
    ]);

    const bodyHtml = await Templates.render('tiny_logiclab/dialog', {
        readonlylabel: readonlyLabel,
        readonlychecked: existing.readOnly,
        analyzerlabel: analyzerLabel,
        analyzerchecked: existing.analyzer,
        presetslabel: presetsLabel,
        presetschecked: existing.showPresets,
        workspacearia: workspaceAria,
    });

    const modal = await ModalSaveCancel.create({title, body: bodyHtml, large: true, removeOnClose: true});
    modal.setSaveButtonText(saveLabel);

    let workspace = null;
    let untouched = '';
    modal.getRoot().on(ModalEvents.shown, async() => {
        const bodyEl = modal.getBody()[0];
        const mount = bodyEl?.querySelector('.tiny-logiclab-builder-mount');
        if (!mount) {
            if (bodyEl) {
                showError(bodyEl, mountFailedText);
            }
            return;
        }
        try {
            const [, {Workspace}] = await Promise.all([
                loadWorkspaceStrings(),
                import('filter_logiclab/ui/workspace-lazy'),
            ]);
            workspace = new Workspace(mount, existing.circuit ?
                {circuit: existing.circuit, showPresets: true} : {preset: existing.preset || 'p01_basic_gates', showPresets: true});
            await workspace.ready;
            untouched = JSON.stringify(workspace.getCircuit());
        } catch (e) {
            workspace = null;
            showError(bodyEl, mountFailedText);
        }
    });

    modal.getRoot().on(ModalEvents.save, async(ev) => {
        const bodyEl = modal.getBody()[0];
        const circuit = workspace ? workspace.getCircuit() : null;
        if (!circuit) {
            ev.preventDefault();
            if (bodyEl) {
                showError(bodyEl, mountFailedText);
            }
            return;
        }
        const readOnly = Boolean(bodyEl?.querySelector('#tiny-logiclab-readonly')?.checked);
        const analyzer = Boolean(bodyEl?.querySelector('#tiny-logiclab-analyzer')?.checked);
        const showPresets = Boolean(bodyEl?.querySelector('#tiny-logiclab-presets')?.checked);
        const placeholderText = await getString('placeholder', component, circuit.nodes.length);
        // An embed that names an exercise keeps the name while only its options change.
        const preset = !existing.circuit && existing.preset && JSON.stringify(circuit) === untouched ? existing.preset : '';
        const result = buildEmbedHtml(circuit, {readOnly, analyzer, showPresets, placeholderText, preset});
        if (!result.ok) {
            ev.preventDefault();
            if (bodyEl) {
                showError(bodyEl, result.error === 'too_large' ? tooLargeText : mountFailedText);
            }
            return;
        }
        if (existingNode) {
            editor.dom.setOuterHTML(existingNode, result.html);
        } else {
            editor.insertContent(`${result.html}<p></p>`);
        }
        editor.nodeChanged();
    });

    modal.show();
}
