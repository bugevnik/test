# Installation

Target environment: 1C-Bitrix Site Management 16.5.4, PHP 5.6.40.

## Install the module

1. Copy the complete directory `local/modules/bug.searchableiblockelement/` to the site's `/local/modules/bug.searchableiblockelement/`.
2. In the administrative panel open the installed-solutions / local-modules page.
3. Find **Searchable IBlock Element User Field** and click Install.
4. Create a user field and choose **Привязка к элементу инфоблока с поиском**.
5. Select the target information block and configure the active-element / ID display options.
6. Enable the standard Bitrix **Multiple** option when more than one element may be selected.

No manual edits to `/local/php_interface/init.php` or `/bitrix/php_interface/init.php` are required. The module installer registers the `main:OnUserTypeBuildList` dependency; uninstalling the module unregisters it.

The owner entity and target information block are independent. For example, a user field attached to sections of iblock 7 can select elements from iblock 24.

## Package contents

- `install/index.php` — module installation and uninstallation.
- `include.php` — event callback bootstrap.
- `lib/searchableiblockelementusertype.php` — custom user-field implementation.
- `ajax.php`, `element_binding.js`, `element_binding.css` — lookup endpoint and admin control assets.

## Endpoint security

The AJAX endpoint accepts a user-field definition ID, not an iblock ID. It loads the field definition, verifies its type, reads its configured target iblock, checks the session token and authorization, and applies iblock read permissions to the search query.

## Acceptance checklist

This repository cannot run the Bitrix runtime. Test on a staging copy of the exact target environment:
- PHP 5.6 syntax check on all module PHP files;
- install / uninstall / reinstall from the admin panel;
- create fields on both section and element entities;
- verify single and multiple save, reopen, replace and clear behavior;
- verify admin-list rendering/editing;
- verify permissions for non-administrator users and inactive elements;
- verify AJAX search by title and by numeric ID.
