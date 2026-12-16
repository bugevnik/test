<?php
/**
 * Searchable iblock element user-field type.
 * Compatible with PHP 5.6 and legacy Bitrix main user fields.
 */
class SearchableIBlockElementUserType
{
    const USER_TYPE_ID = 'searchable_iblock_element';

    public static function GetUserTypeDescription()
    {
        return array(
            'USER_TYPE_ID' => self::USER_TYPE_ID,
            'CLASS_NAME' => __CLASS__,
            'DESCRIPTION' => 'Привязка к элементу инфоблока с поиском',
            'BASE_TYPE' => 'int'
        );
    }

    public static function GetDBColumnType($arUserField)
    {
        global $DB;
        switch (strtolower($DB->type)) {
            case 'mysql':
                return 'int(18)';
            case 'oracle':
                return 'number(18)';
            case 'mssql':
                return 'int';
        }
        return 'int';
    }

    public static function PrepareSettings($arUserField)
    {
        $settings = isset($arUserField['SETTINGS']) && is_array($arUserField['SETTINGS'])
            ? $arUserField['SETTINGS'] : array();

        return array(
            'IBLOCK_ID' => max(0, intval(isset($settings['IBLOCK_ID']) ? $settings['IBLOCK_ID'] : 0)),
            'ACTIVE_FILTER' => isset($settings['ACTIVE_FILTER']) && $settings['ACTIVE_FILTER'] === 'N' ? 'N' : 'Y',
            'SHOW_ID' => isset($settings['SHOW_ID']) && $settings['SHOW_ID'] === 'N' ? 'N' : 'Y'
        );
    }

    public static function GetSettingsHTML($arUserField = false, $arHtmlControl, $bVarsFromForm)
    {
        $name = $arHtmlControl['NAME'];
        $posted = isset($GLOBALS[$name]) && is_array($GLOBALS[$name]) ? $GLOBALS[$name] : array();
        if ($bVarsFromForm) {
            $iblockId = intval(isset($posted['IBLOCK_ID']) ? $posted['IBLOCK_ID'] : 0);
            $active = isset($posted['ACTIVE_FILTER']) && $posted['ACTIVE_FILTER'] === 'Y';
            $showId = isset($posted['SHOW_ID']) && $posted['SHOW_ID'] === 'Y';
        } elseif (is_array($arUserField) && isset($arUserField['SETTINGS'])) {
            $iblockId = intval($arUserField['SETTINGS']['IBLOCK_ID']);
            $active = !isset($arUserField['SETTINGS']['ACTIVE_FILTER']) || $arUserField['SETTINGS']['ACTIVE_FILTER'] !== 'N';
            $showId = !isset($arUserField['SETTINGS']['SHOW_ID']) || $arUserField['SETTINGS']['SHOW_ID'] !== 'N';
        } else {
            $iblockId = 0;
            $active = true;
            $showId = true;
        }

        $html = '<tr><td>Инфоблок для поиска:</td><td>';
        if (CModule::IncludeModule('iblock')) {
            $html .= GetIBlockDropDownList($iblockId, $name.'[IBLOCK_TYPE_ID]', $name.'[IBLOCK_ID]', false,
                'class="adm-detail-iblock-types"', 'class="adm-detail-iblock-list"');
        } else {
            $html .= '<input type="text" name="'.htmlspecialcharsbx($name).'[IBLOCK_ID]" value="'.$iblockId.'" size="8">';
            $html .= '<div>Для настройки типа требуется модуль «Информационные блоки».</div>';
        }
        $html .= '</td></tr>';
        $html .= '<tr><td>Показывать только активные элементы:</td><td><input type="checkbox" name="'.htmlspecialcharsbx($name).'[ACTIVE_FILTER]" value="Y"'.($active ? ' checked="checked"' : '').'></td></tr>';
        $html .= '<tr><td>Показывать ID рядом с названием:</td><td><input type="checkbox" name="'.htmlspecialcharsbx($name).'[SHOW_ID]" value="Y"'.($showId ? ' checked="checked"' : '').'></td></tr>';
        return $html;
    }

    protected static function GetSelectedElements($arUserField, $values)
    {
        $result = array();
        if (!CModule::IncludeModule('iblock')) {
            return $result;
        }
        $iblockId = intval($arUserField['SETTINGS']['IBLOCK_ID']);
        if ($iblockId <= 0) {
            return $result;
        }
        if (!is_array($values)) {
            $values = array($values);
        }
        $ids = array();
        foreach ($values as $value) {
            $id = intval($value);
            if ($id > 0) {
                $ids[] = $id;
            }
        }
        $ids = array_values(array_unique($ids));
        if (!$ids) {
            return $result;
        }
        $rs = CIBlockElement::GetList(
            array('ID' => 'ASC'),
            array('IBLOCK_ID' => $iblockId, 'ID' => $ids, 'CHECK_PERMISSIONS' => 'Y', 'MIN_PERMISSION' => 'R'),
            false, false, array('ID', 'NAME')
        );
        while ($row = $rs->Fetch()) {
            $result[intval($row['ID'])] = $row['NAME'];
        }
        return $result;
    }

    protected static function RenderControl($arUserField, $arHtmlControl, $multiple)
    {
        $fieldId = intval($arUserField['ID']);
        $name = $arHtmlControl['NAME'];
        $values = isset($arHtmlControl['VALUE']) ? $arHtmlControl['VALUE'] : '';
        if ($multiple && !is_array($values)) {
            $values = array();
        }
        if (!$multiple && is_array($values)) {
            $values = reset($values);
        }
        $selected = self::GetSelectedElements($arUserField, $values);
        $disabled = isset($arUserField['EDIT_IN_LIST']) && $arUserField['EDIT_IN_LIST'] !== 'Y';
        $showId = !isset($arUserField['SETTINGS']['SHOW_ID']) || $arUserField['SETTINGS']['SHOW_ID'] !== 'N';
        $instance = 'sie_'.substr(md5(uniqid('', true)), 0, 12);
        $endpoint = '/local/php_interface/include/searchable_iblock_element/ajax.php';
        $html = '<div class="searchable-iblock-element" id="'.$instance.'" data-field-id="'.$fieldId.'" data-endpoint="'.$endpoint.'" data-multiple="'.($multiple ? 'Y' : 'N').'" data-show-id="'.($showId ? 'Y' : 'N').'" data-sessid="'.htmlspecialcharsbx(bitrix_sessid()).'">';
        $html .= '<div class="sie-selected">';
        $html .= '<input type="hidden" class="sie-empty-value" name="'.htmlspecialcharsbx($name).'" value="'.(!$multiple && $selected ? intval(key($selected)) : '').'">';
        foreach ($selected as $id => $title) {
            $caption = ($showId ? '['.$id.'] ' : '').$title;
            $html .= '<span class="sie-chip" data-id="'.$id.'"><span class="sie-chip-title">'.htmlspecialcharsbx($caption).'</span>';
            if (!$disabled) {
                $html .= '<button type="button" class="sie-remove" aria-label="Удалить">&times;</button>';
            }
            if ($multiple) {
                $html .= '<input type="hidden" name="'.htmlspecialcharsbx($name).'" value="'.$id.'">';
            }
            $html .= '</span>';
        }
        $html .= '</div>';
        if (!$disabled) {
            $html .= '<div class="sie-search-wrap"><input type="text" class="sie-search" autocomplete="off" placeholder="Начните вводить название или ID"><div class="sie-results" role="listbox" aria-live="polite"></div></div>';
            $html .= '<div class="sie-status" aria-live="polite"></div>';
        }
        $html .= '</div>';
        self::AddAssets();
        return $html;
    }

    protected static function AddAssets()
    {
        static $added = false;
        global $APPLICATION;
        if ($added) {
            return;
        }
        $added = true;
        $APPLICATION->SetAdditionalCSS('/local/php_interface/include/searchable_iblock_element/element_binding.css');
        $APPLICATION->AddHeadScript('/local/php_interface/include/searchable_iblock_element/element_binding.js');
    }

    public static function GetEditFormHTML($arUserField, $arHtmlControl)
    {
        return self::RenderControl($arUserField, $arHtmlControl, false);
    }

    public static function GetEditFormHTMLMulty($arUserField, $arHtmlControl)
    {
        return self::RenderControl($arUserField, $arHtmlControl, true);
    }

    public static function GetAdminListViewHTML($arUserField, $arHtmlControl)
    {
        $items = self::GetSelectedElements($arUserField, $arHtmlControl['VALUE']);
        if (!$items) {
            return '&nbsp;';
        }
        $showId = !isset($arUserField['SETTINGS']['SHOW_ID']) || $arUserField['SETTINGS']['SHOW_ID'] !== 'N';
        $labels = array();
        foreach ($items as $id => $title) {
            $labels[] = htmlspecialcharsbx(($showId ? '['.$id.'] ' : '').$title);
        }
        return implode(', ', $labels);
    }

    public static function GetAdminListEditHTML($arUserField, $arHtmlControl)
    {
        return self::RenderControl($arUserField, $arHtmlControl, false);
    }

    public static function GetAdminListEditHTMLMulty($arUserField, $arHtmlControl)
    {
        return self::RenderControl($arUserField, $arHtmlControl, true);
    }

    public static function GetAdminListViewHTMLMulty($arUserField, $arHtmlControl)
    {
        return self::GetAdminListViewHTML($arUserField, $arHtmlControl);
    }

    public static function GetFilterHTML($arUserField, $arHtmlControl)
    {
        $filterValue = isset($arHtmlControl['VALUE']) && !is_array($arHtmlControl['VALUE']) ? $arHtmlControl['VALUE'] : '';
        return '<input type="text" name="'.htmlspecialcharsbx($arHtmlControl['NAME']).'" value="'.htmlspecialcharsbx($filterValue).'" placeholder="ID элемента">';
    }

    public static function CheckFields($arUserField, $value)
    {
        $errors = array();
        $iblockId = intval($arUserField['SETTINGS']['IBLOCK_ID']);
        if ($iblockId <= 0) {
            $errors[] = array('id' => $arUserField['FIELD_NAME'], 'text' => 'Не выбран инфоблок для пользовательского поля.');
            return $errors;
        }
        $values = is_array($value) ? $value : array($value);
        $ids = array();
        foreach ($values as $item) {
            if (intval($item) > 0) {
                $ids[] = intval($item);
            }
        }
        $ids = array_values(array_unique($ids));
        if (!$ids) {
            return $errors;
        }
        if (!CModule::IncludeModule('iblock')) {
            $errors[] = array('id' => $arUserField['FIELD_NAME'], 'text' => 'Не удалось подключить модуль инфоблоков.');
            return $errors;
        }
        $found = array();
        $filter = array('IBLOCK_ID' => $iblockId, 'ID' => $ids, 'CHECK_PERMISSIONS' => 'Y', 'MIN_PERMISSION' => 'R');
        if (!isset($arUserField['SETTINGS']['ACTIVE_FILTER']) || $arUserField['SETTINGS']['ACTIVE_FILTER'] !== 'N') {
            $filter['ACTIVE'] = 'Y';
        }
        $rs = CIBlockElement::GetList(array(), $filter, false, false, array('ID'));
        while ($row = $rs->Fetch()) {
            $found[] = intval($row['ID']);
        }
        if (count($found) !== count($ids)) {
            $errors[] = array('id' => $arUserField['FIELD_NAME'], 'text' => 'Одно или несколько выбранных значений не принадлежат целевому инфоблоку.');
        }
        return $errors;
    }

    public static function OnSearchIndex($arUserField)
    {
        $items = self::GetSelectedElements($arUserField, $arUserField['VALUE']);
        return implode("\r\n", array_values($items));
    }
}
