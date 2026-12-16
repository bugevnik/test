<?php
/**
 * Merge this snippet into the existing /local/php_interface/init.php.
 * Do not replace an existing init.php file.
 */

if (
    defined('ADMIN_SECTION')
    && ADMIN_SECTION === true
    && isset($APPLICATION)
    && is_object($APPLICATION)
) {
    $currentPage = $APPLICATION->GetCurPage();
    $sectionIblockId = isset($_REQUEST['IBLOCK_ID']) ? intval($_REQUEST['IBLOCK_ID']) : 0;

    if (
        $currentPage === '/bitrix/admin/iblock_section_edit.php'
        && $sectionIblockId === 24
    ) {
        $APPLICATION->SetAdditionalCSS('/local/admin/custom_userfield/element_binding.css');
        $APPLICATION->AddHeadScript('/local/admin/custom_userfield/element_binding.js');
    }
}
