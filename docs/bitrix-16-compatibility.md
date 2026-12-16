# Bitrix 16.5.4 compatibility notes

## Main user fields vs iblock properties

The supplied HTML came from the section edit form and the field was described as a user field. The relevant extension point is the main module's user-field type registry (OnUserTypeBuildList).

Do not confuse it with custom iblock property types, which use the iblock module event OnIBlockPropertyBuildList and callbacks such as GetPropertyFieldHtml. Those callbacks are not the API for this task.

## Legacy type descriptor

The legacy user-field type descriptor uses the shape:
- USER_TYPE_ID
- CLASS_NAME
- DESCRIPTION
- BASE_TYPE

The native iblock element binding is also a main user-field type and uses an integer element ID as its base value. The custom type will use a distinct identifier and its own rendering/settings callbacks.

## Verify against the exact installed core

Bitrix 16.5.4 is old enough that current D7 documentation is not authoritative for runtime signatures. Before coding the callbacks, inspect the matching core files on a 16.5.4 test installation, especially:
- /bitrix/modules/main/classes/general/usertype.php
- /bitrix/modules/main/classes/general/usertypeelement.php
- /bitrix/modules/iblock/classes/general/iblock.php (for element queries / permissions)

The inspected legacy manager invokes the edit callbacks with two arguments: `($arUserField, $arHtmlControl)`. For multiple edit forms it checks for the method named `GetEditFormHTMLMulty` (legacy spelling with one “l” in “Multy”). Settings are called as `GetSettingsHTML($arUserField, $arHtmlControl, $bVarsFromForm)`. The type validation callback follows the native type contract `CheckFields($arUserField, $value)` and returns an array of errors (empty when valid).

## Value storage

The field should store the selected element ID(s) using the same integer value model as the built-in element binding type. Do not serialize arbitrary JSON into a string field and do not create a custom database table unless inspection of 16.5.4 proves the user-field manager cannot represent the required values.

The built-in MULTIPLE setting should be respected by the user-field manager. The implementation must follow the exact array/value contract used by native integer-based multiple user fields in this Bitrix release.
