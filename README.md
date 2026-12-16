# Searchable IBlock Element — custom Bitrix user-field type

Reusable main-module user-field type for legacy 1C-Bitrix installations.

**Target:** Bitrix Site Management 16.5.4, PHP 5.6.40.

## What it does

Adds the user-field type **«Привязка к элементу инфоблока с поиском»**. Each field definition has its own target information block. The edit control searches elements over AJAX and supports both single and the standard Bitrix multiple-value mode.

It is independent of the owner entity: the field can be attached to sections or elements of any information block and select from a different target information block.

## Install

See [docs/installation.md](docs/installation.md). In brief, copy the `local/php_interface/include/searchable_iblock_element` directory and include its `init.php` from `/local/php_interface/init.php`.

## Implementation

- Main-module extension point: `OnUserTypeBuildList`.
- Type ID: `searchable_iblock_element`.
- Stored values: standard integer element IDs; standard user-field `MULTIPLE` flag controls multiplicity.
- Search endpoint trusts the field definition ID only; target iblock is read from server-side field settings.
- Vanilla JavaScript + XMLHttpRequest; no third-party dependencies.
- PHP 5.6-compatible syntax; legacy Bitrix APIs only.

## Development status

Initial implementation is committed to `feature/universal-user-field`. It still requires acceptance testing on an actual Bitrix 16.5.4 / PHP 5.6.40 staging site. See [the test checklist](docs/installation.md#current-implementation-status), [architecture](docs/architecture.md), and [compatibility notes](docs/bitrix-16-compatibility.md).
