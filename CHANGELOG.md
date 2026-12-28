# Changelog

## 0.4.1 - 2026-12-28 (stable)

- Fixed: a double click on an embed that names an exercise (`data-preset`) opens that exercise; it used to open Basic gates, and saving replaced the exercise. The embed keeps the name while the circuit is unchanged.
- Requires filter_logiclab 0.5.1.

## 0.4.0 - 2026-12-27 (stable)

- New option in the dialog: show the exercise menu to students.
- The LogicLab workspace is loaded only when the dialog opens.
- Requires filter_logiclab 0.5.0.

## 0.3.2 - 2026-12-05 (stable)
- The embed card styles are in editor_styles.css, the only stylesheet Moodle loads into the editor, so the card shows. The toolbar icon is drawn as an outline: Moodle CSS filled the shapes.

## 0.3.1 - 2026-12-05 (stable)
- The embed in the editor is shown as a card with a header, as in CodeLab.

## 0.3.0

- Requires filter_logiclab 0.3.0 or later, so the exercise menu offers exercises 28 to 37 (tri-state buffer, buses, integrated circuits, ALU, RAM, ROM and DC mode).
- Updated Marketplace description with live demo links.

## 0.2.0

- TinyMCE button and menu item that insert and edit LogicLab circuits, with options to lock editing and to hide the analysis.
- English and Serbian (Latin and Cyrillic) strings.
