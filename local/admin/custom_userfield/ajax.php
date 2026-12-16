<?php
/**
 * AJAX search for the configured target iblock of UF_CONTENT.
 * Compatible with PHP 5.6 and legacy Bitrix core.
 */

define('NO_KEEP_STATISTIC', true);
define('NOT_CHECK_PERMISSIONS', false);

require($_SERVER['DOCUMENT_ROOT'] . '/bitrix/modules/main/include/prolog_before.php');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function bxElementBindingJson($data)
{
    echo json_encode($data);
    die();
}

if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Bitrix bootstrap failed'
    ));
}

if (!isset($USER) || !$USER->IsAuthorized()) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Требуется авторизация'
    ));
}

if (!check_bitrix_sessid()) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Сессия истекла. Обновите страницу.'
    ));
}

if (!CModule::IncludeModule('iblock')) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Модуль инфоблоков не установлен'
    ));
}

$fieldId = isset($_POST['field_id']) ? intval($_POST['field_id']) : 0;
$query = isset($_POST['query']) ? trim((string)$_POST['query']) : '';

/*
 * This first prototype is deliberately bound to the exact field shown
 * in the supplied admin HTML: field ID 4, UF_CONTENT on sections of iblock 24.
 */
if ($fieldId !== 4) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Недопустимое пользовательское поле'
    ));
}

if (strlen($query) < 2 || strlen($query) > 200) {
    bxElementBindingJson(array(
        'success' => true,
        'items' => array()
    ));
}

$fieldResult = CUserTypeEntity::GetList(
    array(),
    array('ID' => $fieldId)
);
$field = $fieldResult ? $fieldResult->Fetch() : false;

if (
    !$field
    || $field['FIELD_NAME'] !== 'UF_CONTENT'
    || $field['ENTITY_ID'] !== 'IBLOCK_24_SECTION'
    || $field['USER_TYPE_ID'] !== 'iblock_element'
) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Настройки пользовательского поля не совпадают с ожидаемыми'
    ));
}

$settings = isset($field['SETTINGS']) ? $field['SETTINGS'] : array();
if (is_string($settings)) {
    $unserializedSettings = @unserialize($settings);
    $settings = is_array($unserializedSettings) ? $unserializedSettings : array();
}

$targetIblockId = isset($settings['IBLOCK_ID']) ? intval($settings['IBLOCK_ID']) : 0;
if ($targetIblockId <= 0) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'В настройках поля не указан инфоблок'
    ));
}

$permission = CIBlock::GetPermission($targetIblockId);
if (!in_array($permission, array('R', 'U', 'W', 'X'), true)) {
    bxElementBindingJson(array(
        'success' => false,
        'error' => 'Недостаточно прав для просмотра элементов инфоблока'
    ));
}

$filter = array(
    'IBLOCK_ID' => $targetIblockId,
    'CHECK_PERMISSIONS' => 'Y',
    'MIN_PERMISSION' => 'R'
);

/* Exact ID search is useful when an administrator pastes an element ID. */
if (preg_match('/^[0-9]+$/', $query)) {
    $filter['ID'] = intval($query);
} else {
    $filter['%NAME'] = $query;
}

$items = array();
$elementResult = CIBlockElement::GetList(
    array('NAME' => 'ASC', 'ID' => 'ASC'),
    $filter,
    false,
    array('nTopCount' => 30),
    array('ID', 'NAME')
);

while ($element = $elementResult->Fetch()) {
    $items[] = array(
        'id' => (string)$element['ID'],
        'name' => (string)$element['NAME']
    );
}

bxElementBindingJson(array(
    'success' => true,
    'items' => $items
));
