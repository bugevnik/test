# Bitrix 16.5: AJAX element binding field (prototype)

A dependency-free administrative UI enhancement for the standard Bitrix user field "Привязка к элементу" (iblock_element), designed for PHP 5.6.

## Current prototype target

- Admin page: /bitrix/admin/iblock_section_edit.php
- Section iblock: 24
- User field ID: 4
- User field code: UF_CONTENT

The enhancement keeps the original select[name="UF_CONTENT"] in the form and updates its value, so normal Bitrix form submission remains responsible for saving.

## Files

- local/admin/custom_userfield/element_binding.js — custom dropdown, local filtering, AJAX search.
- local/admin/custom_userfield/element_binding.css — isolated styles.
- local/admin/custom_userfield/ajax.php — permission-checked element search endpoint.
- install/init-snippet.php — code to merge into the existing /local/php_interface/init.php.

## Installation

1. Back up the site and the current /local/php_interface/init.php.
2. Copy the local directory from this repository into the site's document root.
3. Merge install/init-snippet.php into the existing /local/php_interface/init.php. Do not replace an existing init.php; preserve its current contents.
4. Clear Bitrix cache if the admin page keeps serving old assets.
5. Open a section of iblock 24 and test selecting/saving an element.

The snippet activates only for iblock 24's section edit page and field UF_CONTENT. The AJAX endpoint independently verifies field ID, entity ID, field code, type and the target iblock configured in the user field.

## Notes

- No third-party JavaScript or CSS libraries are used.
- PHP code avoids syntax newer than PHP 5.6.
- Existing options are searchable locally immediately; after two characters the endpoint searches the configured target iblock and returns up to 30 matches.
- This is an initial prototype. Test on a staging copy first. If the field's actual target iblock or settings differ, inspect user field ID 4 before enabling it.
