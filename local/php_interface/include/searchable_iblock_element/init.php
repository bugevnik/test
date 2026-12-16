<?php
if (!class_exists('SearchableIBlockElementUserType')) {
    require_once dirname(__FILE__).'/usertype.php';
}
AddEventHandler('main', 'OnUserTypeBuildList', array('SearchableIBlockElementUserType', 'GetUserTypeDescription'));
