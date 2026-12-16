# Architecture

## 1. Correct Bitrix extension point

The requested field is a **main-module user field** (пользовательское поле), like the field shown on the section edit form. It is not an information-block property (пользовательское свойство инфоблока).

Register the type through:

- module: main
- event: OnUserTypeBuildList
- unique USER_TYPE_ID: searchable_iblock_element
- CLASS_NAME: SearchableIBlockElementUserType
- BASE_TYPE: int

Do not register through OnIBlockPropertyBuildList. That event is for iblock element properties and is a different API.

## 2. Scope and reusability

The type must work when attached to user-field entities belonging to:
- sections of any iblock (for example IBLOCK_{ownerId}_SECTION);
- elements of any iblock (for example IBLOCK_{ownerId}_ELEMENT).

The iblock that owns the entity and the iblock from which the selected element is taken are independent.

Each user-field definition stores its own settings. The target iblock is read from that field's SETTINGS at runtime. No field ID, FIELD_NAME, owner iblock ID, or target iblock ID may be hardcoded.

## 3. Field settings

First implementation settings:
- IBLOCK_ID — required target iblock, selected from available iblocks;
- ACTIVE_FILTER — whether inactive elements are excluded (default Y);
- SHOW_ID — whether the element ID is shown next to the title (default Y).

The built-in MULTIPLE flag of the user field controls one or many selected elements. It is not duplicated as a custom setting.

The settings form must preserve submitted values when validation fails and must safely handle a field being edited after its target iblock was deleted.

## 4. Rendering and value contract

- Render the control from the user-type edit callback using the current field's HTML control name and value.
- Keep the actual submitted value(s) in ordinary form controls with the exact names supplied by Bitrix.
- For multiple fields, implement the legacy multiple edit callback and preserve the array-shaped values expected by the user-field manager.
- Existing stored values must be resolved to element titles even if those elements are not in the first AJAX result page.
- A cleared control must submit an empty value in the shape expected by Bitrix.
- Do not use the original iblock_element user type behind the scenes; this is a separate registered type with its own UI.

## 5. AJAX search

The endpoint receives the current user-field identifier and search text. It must not trust a client-supplied target iblock ID.

Server-side flow:
1. Bootstrap Bitrix.
2. Require an authenticated administrative session and validate the Bitrix session token.
3. Load the user-field definition by the supplied field identifier.
4. Verify USER_TYPE_ID is searchable_iblock_element.
5. Read the configured target IBLOCK_ID from the field's SETTINGS.
6. Verify access to the target iblock and apply element-level permission checks in the element query.
7. Validate and normalize the search string.
8. Search by element name and optionally exact numeric ID.
9. Return a bounded JSON result containing only ID and name.

The endpoint must not expose arbitrary iblocks by accepting a free target IBLOCK_ID from the browser.

## 6. JavaScript and CSS

- Vanilla JavaScript and XMLHttpRequest; no jQuery dependency and no external plugins.
- Namespace all CSS classes under .searchable-iblock-element.
- Debounce text input.
- Abort or ignore stale requests.
- Render server-returned strings using textContent, never HTML concatenation.
- Support mouse, keyboard (arrows, Enter, Escape), focus, outside click, clear, and loading/empty/error states.
- Multiple selection must show removable selected chips and preserve all selected IDs.
- The script must initialize controls by a data attribute / generated instance ID, not by a fixed field name.
- Support more than one instance of this field on a single admin form.

## 7. PHP 5.6 and Bitrix 16.5 constraints

- No namespaces, scalar/return type declarations, anonymous classes, null coalescing, short array syntax is avoided for broad legacy consistency.
- Use legacy event registration AddEventHandler('main', 'OnUserTypeBuildList', ...).
- Do not use D7-only APIs, modern user-field BaseType, or modern AJAX actions.
- Avoid relying on APIs introduced after Bitrix 16.5.
- Use CModule::IncludeModule('iblock'), CIBlock, CIBlockElement, CUserTypeEntity and legacy global user-field APIs where appropriate.

## 8. Required callbacks / behavior checklist

Implement and test the methods supported by the 16.5 main user-field manager:
- GetUserTypeDescription
- GetDBColumnType
- PrepareSettings
- GetSettingsHTML
- GetEditFormHTML
- GetEditFormHTMLMulty
- GetAdminListViewHTML
- GetAdminListEditHTML / GetAdminListEditHTMLMulty if the manager invokes them
- GetFilterHTML
- CheckFields
- OnBeforeSave if required by the storage contract

The exact callback signatures and whether a callback is optional must be confirmed against the installed 16.5.4 core source before finalizing. Do not copy modern D7 method signatures into this implementation.

## 9. Installation

The eventual package should be copyable into /local:
- /local/php_interface/init.php (or a small include required from it)
- /local/php_interface/include/searchable_iblock_element/
  - usertype.php
  - ajax.php or a controlled endpoint under /local/tools/
  - element_binding.js
  - element_binding.css

Registration must be loaded on every request early enough for the user-field type to appear in the creation/edit form. Asset loading should be conditional on forms that actually render this type, or safely initialized only when its markup exists.

## 10. Acceptance tests

1. Create a field of this type on sections of iblock A, targeting iblock B.
2. Create another field on elements of iblock C, targeting iblock D.
3. Confirm each field searches only its own configured target iblock.
4. Confirm two instances on one form do not collide.
5. Save, reopen, change and clear a single value.
6. Save, reopen, add and remove multiple values.
7. Search an element that is not in the initial visible results.
8. Confirm inactive-element behavior matches settings.
9. Confirm unauthorized requests and invalid session tokens are rejected.
10. Confirm wrong user-field IDs/types cannot be used to search.
11. Confirm PHP 5.6 parses all PHP files and Bitrix 16.5.4 renders the type.
