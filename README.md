# Searchable IBlock Element — custom Bitrix user-field type

A reusable custom **main-module user-field type** for legacy 1C-Bitrix installations.

Target platform: Bitrix Site Management 16.5.4, PHP 5.6.40.

## Goal

Add a distinct user-field type named **"Привязка к элементу с поиском"**. When creating a user field, an administrator chooses the target information block. In edit forms, the field renders a custom searchable dropdown with AJAX lookup.

The type is intended for user fields attached to sections and elements of any information block. It is not tied to a particular field code, field ID, owner iblock ID, or target iblock ID.

## Current development status

Architecture and compatibility research. The abandoned one-off prototype for UF_CONTENT has been removed from this feature branch.

See [docs/architecture.md](docs/architecture.md) for the implementation contract and [docs/bitrix-16-compatibility.md](docs/bitrix-16-compatibility.md) for legacy API notes.

## Compatibility rules

- PHP syntax compatible with PHP 5.6.
- No third-party JavaScript plugins.
- No Composer, npm, or build step.
- Use the legacy main-module user-field extension point: OnUserTypeBuildList.
- Keep value storage compatible with the standard integer element-ID model.
- Resolve target iblock and field metadata from the user-field settings at runtime.

## Development branch

feature/universal-user-field
