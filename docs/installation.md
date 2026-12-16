# Installation

Target: 1C-Bitrix Site Management 16.5.4, PHP 5.6.

1. Copy the directory `local/php_interface/include/searchable_iblock_element/` into the site's matching directory.
2. Add this line to `/local/php_interface/init.php` (create the file if it does not exist):

   ```php
   <?php
   require_once $_SERVER['DOCUMENT_ROOT'].'/local/php_interface/include/searchable_iblock_element/init.php';
   ```

3. In the administrative user-field editor, create a field and choose **Привязка к элементу инфоблока с поиском**.
4. Select the target information block and configure the active-element / ID display options.
5. Choose the standard Bitrix **Multiple** option if more than one element must be selected.

The owner entity and target information block are independent. For example, a user field attached to sections of iblock 7 can select elements from iblock 24.

## Endpoint security

The AJAX endpoint accepts a user-field definition ID, not an iblock ID. It loads the field definition, verifies its type, reads its configured target iblock, checks the session token and authorization, and applies iblock read permissions to the search query.

## Current implementation status

This is an initial implementation intended for installation and acceptance testing on the exact Bitrix 16.5.4 / PHP 5.6.40 environment. The repository does not contain a Bitrix runtime, so the final checks must be performed on a staging copy:
- PHP 5.6 syntax check;
- create fields on both section and element entities;
- verify single and multiple save/reopen/clear behavior;
- verify admin-list rendering/editing;
- verify permissions for non-administrator users and inactive elements.
