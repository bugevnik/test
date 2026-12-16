<?php
IncludeModuleLangFile(__FILE__);

class ist_searchableiblockelement extends CModule
{
    public $MODULE_ID = 'ist.searchableiblockelement';
    public $MODULE_VERSION;
    public $MODULE_VERSION_DATE;
    public $MODULE_NAME;
    public $MODULE_DESCRIPTION;
    public $PARTNER_NAME = 'ИСТ';
    public $PARTNER_URI = '';

    public function __construct()
    {
        $arModuleVersion = array();
        include __DIR__.'/version.php';
        $this->MODULE_VERSION = $arModuleVersion['VERSION'];
        $this->MODULE_VERSION_DATE = $arModuleVersion['VERSION_DATE'];
        $this->MODULE_NAME = 'Поиск и привязка элементов инфоблока';
        $this->MODULE_DESCRIPTION = 'Пользовательское поле главного модуля для поиска и выбора элементов информационного блока.';
    }

    public function DoInstall()
    {
        RegisterModule($this->MODULE_ID);
        RegisterModuleDependences(
            'main',
            'OnUserTypeBuildList',
            $this->MODULE_ID,
            'SearchableIBlockElementUserType',
            'GetUserTypeDescription',
            100,
            '/local/modules/'.$this->MODULE_ID.'/include.php'
        );
    }

    public function DoUninstall()
    {
        UnRegisterModuleDependences(
            'main',
            'OnUserTypeBuildList',
            $this->MODULE_ID,
            'SearchableIBlockElementUserType',
            'GetUserTypeDescription',
            '/local/modules/'.$this->MODULE_ID.'/include.php'
        );
        UnRegisterModule($this->MODULE_ID);
    }
}
