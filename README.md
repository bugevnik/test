# Searchable IBlock Element — Bitrix module

Installable module for Bitrix Site Management 16.5.4 and PHP 5.6.40.

Module ID: `bug.searchableiblockelement`

Adds the user-field type **«Привязка к элементу инфоблока с поиском»**. Each field definition chooses its own target information block; the owner entity and target block are independent. Standard Bitrix `MULTIPLE` controls single/multiple values.

## Installation

1. Copy `local/modules/bug.searchableiblockelement/` to the same path on the site.
2. In the administrative panel open **Marketplace → Установленные решения** (or the local modules installation page), find **Searchable IBlock Element User Field**, and install it.
3. Create a user field and choose the new type. Select its target information block and options.

No edits to either `/local/php_interface/init.php` or `/bitrix/php_interface/init.php` are required. The installer registers `OnUserTypeBuildList`; the uninstaller removes that registration.

## Package

- `install/index.php` — module installation/uninstallation.
- `include.php` — event callback bootstrap.
- `lib/searchableiblockelementusertype.php` — custom user-field class.
- `ajax.php`, `element_binding.js`, `element_binding.css` — search endpoint and control assets.

## Status

Initial module package. It requires acceptance testing on an actual Bitrix 16.5.4 / PHP 5.6.40 staging site. See [installation and test checklist](docs/installation.md), [architecture](docs/architecture.md), and [compatibility notes](docs/bitrix-16-compatibility.md).
