<?php
define('NO_KEEP_STATISTIC', true);
define('NOT_CHECK_PERMISSIONS', true);
define('BX_PUBLIC_MODE', true);
ob_start();
require($_SERVER['DOCUMENT_ROOT'].'/bitrix/modules/main/include/prolog_before.php');

header('Content-Type: application/json; charset=UTF-8');

function sie_json_response($data, $status)
{
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    if ($status) {
        header('HTTP/1.1 '.$status);
    }
    $json = json_encode($data);
    if ($json === false) {
        $json = '{"error":"Не удалось сформировать JSON-ответ. Проверьте кодировку названий элементов инфоблока."}';
    }
    echo $json;
    die();
}

if (!$USER->IsAuthorized() || !check_bitrix_sessid()) {
    sie_json_response(array('error' => 'Требуется авторизация и действующая сессия.'), '403 Forbidden');
}
if (!CModule::IncludeModule('iblock')) {
    sie_json_response(array('error' => 'Модуль инфоблоков недоступен.'), '500 Internal Server Error');
}

$fieldId = intval(isset($_REQUEST['field_id']) ? $_REQUEST['field_id'] : 0);
$query = trim(isset($_REQUEST['q']) ? $_REQUEST['q'] : '');
$queryUtf8 = $query;
if (defined('SITE_CHARSET') && strtoupper(SITE_CHARSET) !== 'UTF-8' && method_exists($APPLICATION, 'ConvertCharset')) {
    $query = $APPLICATION->ConvertCharset($queryUtf8, 'UTF-8', SITE_CHARSET);
}
if ($fieldId <= 0 || ($query !== '' && strlen($query) < 2)) {
    sie_json_response(array('items' => array()), '');
}
if (function_exists('mb_substr')) {
    $query = mb_substr($query, 0, 100, defined('SITE_CHARSET') ? SITE_CHARSET : 'UTF-8');
} else {
    $query = substr($query, 0, 100);
}

$rsField = CUserTypeEntity::GetList(array(), array('ID' => $fieldId));
$arField = $rsField->Fetch();
if (!$arField || $arField['USER_TYPE_ID'] !== 'searchable_iblock_element') {
    sie_json_response(array('error' => 'Неизвестное пользовательское поле.'), '404 Not Found');
}
$rawSettings = isset($arField['SETTINGS']) ? $arField['SETTINGS'] : array();
if (is_array($rawSettings)) {
    $settings = $rawSettings;
} elseif (is_string($rawSettings) && strlen($rawSettings)) {
    $settings = unserialize($rawSettings);
} else {
    $settings = array();
}
if (!is_array($settings)) {
    $settings = array();
}
$iblockId = intval(isset($settings['IBLOCK_ID']) ? $settings['IBLOCK_ID'] : 0);
if ($iblockId <= 0 || CIBlock::GetPermission($iblockId) < 'R') {
    sie_json_response(array('error' => 'Нет доступа к целевому инфоблоку.'), '403 Forbidden');
}

$activeOnly = !isset($settings['ACTIVE_FILTER']) || $settings['ACTIVE_FILTER'] !== 'N';
$filter = array(
    'IBLOCK_ID' => $iblockId,
    'CHECK_PERMISSIONS' => 'Y',
    'MIN_PERMISSION' => 'R',
    '%NAME' => $query
);
if ($activeOnly) {
    $filter['ACTIVE'] = 'Y';
}
$items = array();
$rs = CIBlockElement::GetList(
    array('NAME' => 'ASC', 'ID' => 'ASC'),
    $filter,
    false,
    array('nTopCount' => 50),
    array('ID', 'NAME')
);
while ($row = $rs->Fetch()) {
    $name = $row['NAME'];
    if (defined('SITE_CHARSET') && strtoupper(SITE_CHARSET) !== 'UTF-8' && method_exists($APPLICATION, 'ConvertCharset')) {
        $name = $APPLICATION->ConvertCharset($name, SITE_CHARSET, 'UTF-8');
    }
    $items[intval($row['ID'])] = array('id' => intval($row['ID']), 'name' => $name);
}
if (ctype_digit($query)) {
    $idFilter = array(
        'IBLOCK_ID' => $iblockId,
        '=ID' => intval($query),
        'CHECK_PERMISSIONS' => 'Y',
        'MIN_PERMISSION' => 'R'
    );
    if ($activeOnly) {
        $idFilter['ACTIVE'] = 'Y';
    }
    $byId = CIBlockElement::GetList(array(), $idFilter, false, array('nTopCount' => 1), array('ID', 'NAME'));
    while ($row = $byId->Fetch()) {
        $name = $row['NAME'];
        if (defined('SITE_CHARSET') && strtoupper(SITE_CHARSET) !== 'UTF-8' && method_exists($APPLICATION, 'ConvertCharset')) {
            $name = $APPLICATION->ConvertCharset($name, SITE_CHARSET, 'UTF-8');
        }
        $items[intval($row['ID'])] = array('id' => intval($row['ID']), 'name' => $name);
    }
}
sie_json_response(array('items' => array_values($items)), '');
