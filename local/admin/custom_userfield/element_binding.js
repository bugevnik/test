(function () {
    'use strict';

    var FIELD_NAME = 'UF_CONTENT';
    var FIELD_ID = 4;
    var AJAX_URL = '/local/admin/custom_userfield/ajax.php';
    var MIN_AJAX_LENGTH = 2;
    var DEBOUNCE_DELAY = 300;
    var MAX_LOCAL_RESULTS = 80;

    function ready(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    }

    function createElement(tag, className, text) {
        var element = document.createElement(tag);
        if (className) {
            element.className = className;
        }
        if (typeof text !== 'undefined') {
            element.textContent = text;
        }
        return element;
    }

    function getSessionId() {
        if (window.BX && typeof window.BX.bitrix_sessid === 'function') {
            return window.BX.bitrix_sessid();
        }

        var input = document.querySelector('input[name="sessid"]');
        return input ? input.value : '';
    }

    function encodeFormData(data) {
        var parts = [];
        var key;
        for (key in data) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(data[key]));
            }
        }
        return parts.join('&');
    }

    function requestItems(query, callback) {
        var xhr = new XMLHttpRequest();
        xhr.open('POST', AJAX_URL, true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) {
                return;
            }

            if (xhr.status < 200 || xhr.status >= 300) {
                callback(new Error('HTTP ' + xhr.status));
                return;
            }

            var response;
            try {
                response = JSON.parse(xhr.responseText);
            } catch (error) {
                callback(new Error('Некорректный ответ сервера'));
                return;
            }

            if (!response || response.success !== true || !response.items) {
                callback(new Error(response && response.error ? response.error : 'Ошибка поиска'));
                return;
            }

            callback(null, response.items);
        };

        xhr.send(encodeFormData({
            sessid: getSessionId(),
            field_id: FIELD_ID,
            query: query
        }));
        return xhr;
    }

    function getOptionItems(select) {
        var items = [];
        var i;
        for (i = 0; i < select.options.length; i++) {
            var option = select.options[i];
            if (option.value !== '') {
                items.push({
                    id: option.value,
                    name: option.text.replace(/^\s+|\s+$/g, '')
                });
            }
        }
        return items;
    }

    function normalize(value) {
        return String(value || '').toLocaleLowerCase();
    }

    function highlightText(container, text, query) {
        var source = String(text || '');
        var needle = String(query || '');
        var index = needle ? normalize(source).indexOf(normalize(needle)) : -1;

        if (index < 0) {
            container.textContent = source;
            return;
        }

        container.appendChild(document.createTextNode(source.substring(0, index)));
        var mark = createElement('mark', '', source.substring(index, index + needle.length));
        container.appendChild(mark);
        container.appendChild(document.createTextNode(source.substring(index + needle.length)));
    }

    function initSelect(select) {
        if (!select || select.getAttribute('data-bx-binding-ready') === 'Y') {
            return;
        }

        select.setAttribute('data-bx-binding-ready', 'Y');

        var wrapper = createElement('div', 'bx-element-binding');
        var control = createElement('button', 'bx-element-binding__control');
        control.type = 'button';
        control.setAttribute('aria-haspopup', 'listbox');
        control.setAttribute('aria-expanded', 'false');

        var valueLabel = createElement('span', 'bx-element-binding__value');
        var clearButton = createElement('span', 'bx-element-binding__clear', '×');
        clearButton.setAttribute('role', 'button');
        clearButton.setAttribute('tabindex', '0');
        clearButton.setAttribute('aria-label', 'Очистить выбор');

        var arrow = createElement('span', 'bx-element-binding__arrow', '▼');
        control.appendChild(valueLabel);
        control.appendChild(clearButton);
        control.appendChild(arrow);

        var dropdown = createElement('div', 'bx-element-binding__dropdown');
        var search = createElement('input', 'bx-element-binding__search');
        search.type = 'text';
        search.autocomplete = 'off';
        search.placeholder = 'Поиск по названию или ID...';
        search.setAttribute('aria-label', 'Поиск элемента');

        var results = createElement('div', 'bx-element-binding__results');
        results.setAttribute('role', 'listbox');
        dropdown.appendChild(search);
        dropdown.appendChild(results);

        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(control);
        wrapper.appendChild(dropdown);
        wrapper.appendChild(select);
        select.className = (select.className ? select.className + ' ' : '') + 'bx-element-binding__native';

        var allLocalItems = getOptionItems(select);
        var requestTimer = null;
        var activeRequest = null;
        var requestSequence = 0;
        var activeIndex = -1;
        var currentItems = [];

        function selectedOption() {
            return select.options[select.selectedIndex] || null;
        }

        function updateValue() {
            var option = selectedOption();
            var hasValue = !!(option && option.value !== '');

            wrapper.className = 'bx-element-binding' + (hasValue ? ' has-value' : '') +
                (wrapper.className.indexOf('is-open') !== -1 ? ' is-open' : '');

            if (hasValue) {
                valueLabel.className = 'bx-element-binding__value';
                valueLabel.textContent = option.text.replace(/^\s+|\s+$/g, '');
            } else {
                valueLabel.className = 'bx-element-binding__value bx-element-binding__placeholder';
                valueLabel.textContent = 'Выберите элемент';
            }
        }

        function closeDropdown() {
            wrapper.className = wrapper.className.replace(/\s*is-open/g, '');
            control.setAttribute('aria-expanded', 'false');
            activeIndex = -1;
        }

        function openDropdown() {
            wrapper.className += wrapper.className.indexOf('is-open') === -1 ? ' is-open' : '';
            control.setAttribute('aria-expanded', 'true');
            search.value = '';
            renderItems(allLocalItems.slice(0, MAX_LOCAL_RESULTS), '', 'Введите название для поиска по всему инфоблоку');
            search.focus();
        }

        function addOption(item) {
            var option = null;
            var i;
            for (i = 0; i < select.options.length; i++) {
                if (String(select.options[i].value) === String(item.id)) {
                    option = select.options[i];
                    break;
                }
            }

            if (!option) {
                option = new Option(item.name, item.id);
                select.add(option);
            } else {
                option.text = item.name;
            }

            select.value = String(item.id);
        }

        function chooseItem(item) {
            if (String(item.id) === '') {
                select.value = '';
            } else {
                addOption(item);
            }

            updateValue();
            closeDropdown();

            var event;
            if (document.createEvent) {
                event = document.createEvent('HTMLEvents');
                event.initEvent('change', true, false);
                select.dispatchEvent(event);
            }
        }

        function renderItems(items, query, emptyMessage) {
            results.innerHTML = '';
            currentItems = items || [];
            activeIndex = -1;

            if (!currentItems.length) {
                results.appendChild(createElement('div', 'bx-element-binding__empty',
                    emptyMessage || 'Ничего не найдено'));
                return;
            }

            var i;
            for (i = 0; i < currentItems.length; i++) {
                (function (item, index) {
                    var button = createElement('button', 'bx-element-binding__item');
                    button.type = 'button';
                    button.setAttribute('role', 'option');
                    button.setAttribute('data-index', index);

                    var id = createElement('span', 'bx-element-binding__item-id', '#' + item.id);
                    var name = createElement('span', 'bx-element-binding__item-name');
                    highlightText(name, item.name, query);

                    button.appendChild(id);
                    button.appendChild(name);
                    button.addEventListener('click', function () {
                        chooseItem(item);
                    });
                    results.appendChild(button);
                }(currentItems[i], i));
            }
        }

        function filterLocal(query) {
            var filtered = [];
            var needle = normalize(query);
            var i;

            for (i = 0; i < allLocalItems.length; i++) {
                if (
                    normalize(allLocalItems[i].name).indexOf(needle) !== -1
                    || String(allLocalItems[i].id).indexOf(query) !== -1
                ) {
                    filtered.push(allLocalItems[i]);
                }
                if (filtered.length >= MAX_LOCAL_RESULTS) {
                    break;
                }
            }

            return filtered;
        }

        function searchItems(query) {
            var sequence = ++requestSequence;
            if (activeRequest && activeRequest.abort) {
                activeRequest.abort();
                activeRequest = null;
            }

            var localItems = filterLocal(query);
            renderItems(localItems, query, 'Ничего не найдено среди загруженных элементов');

            if (query.length < MIN_AJAX_LENGTH) {
                return;
            }

            if (!getSessionId()) {
                return;
            }

            var status = createElement('div', 'bx-element-binding__status', 'Поиск...');
            results.appendChild(status);

            activeRequest = requestItems(query, function (error, items) {
                if (sequence !== requestSequence || wrapper.className.indexOf('is-open') === -1) {
                    return;
                }

                activeRequest = null;

                if (error) {
                    status.className = 'bx-element-binding__status is-error';
                    status.textContent = 'Не удалось выполнить AJAX-поиск. Показаны загруженные варианты.';
                    return;
                }

                renderItems(items, query, 'Ничего не найдено');
            });
        }

        control.addEventListener('click', function () {
            if (wrapper.className.indexOf('is-open') !== -1) {
                closeDropdown();
            } else {
                openDropdown();
            }
        });

        function clearSelection(event) {
            event.preventDefault();
            event.stopPropagation();
            chooseItem({ id: '', name: '' });
        }

        clearButton.addEventListener('click', clearSelection);
        clearButton.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ' || event.keyCode === 13 || event.keyCode === 32) {
                clearSelection(event);
            }
        });

        search.addEventListener('input', function () {
            if (requestTimer) {
                window.clearTimeout(requestTimer);
            }
            requestTimer = window.setTimeout(function () {
                searchItems(search.value.replace(/^\s+|\s+$/g, ''));
            }, DEBOUNCE_DELAY);
        });

        search.addEventListener('keydown', function (event) {
            var buttons = results.querySelectorAll('.bx-element-binding__item');

            if (event.key === 'ArrowDown' || event.keyCode === 40) {
                event.preventDefault();
                activeIndex = Math.min(activeIndex + 1, buttons.length - 1);
            } else if (event.key === 'ArrowUp' || event.keyCode === 38) {
                event.preventDefault();
                activeIndex = Math.max(activeIndex - 1, 0);
            } else if (event.key === 'Enter' || event.keyCode === 13) {
                event.preventDefault();
                if (activeIndex >= 0 && currentItems[activeIndex]) {
                    chooseItem(currentItems[activeIndex]);
                }
                return;
            } else if (event.key === 'Escape' || event.keyCode === 27) {
                closeDropdown();
                control.focus();
                return;
            } else {
                return;
            }

            var i;
            for (i = 0; i < buttons.length; i++) {
                buttons[i].className = 'bx-element-binding__item' + (i === activeIndex ? ' is-active' : '');
            }
            if (buttons[activeIndex]) {
                buttons[activeIndex].scrollIntoView(false);
            }
        });

        document.addEventListener('click', function (event) {
            if (!wrapper.contains(event.target)) {
                closeDropdown();
            }
        });

        select.addEventListener('change', updateValue);
        updateValue();
    }

    ready(function () {
        var selects = document.querySelectorAll('select[name="' + FIELD_NAME + '"]');
        var i;
        for (i = 0; i < selects.length; i++) {
            initSelect(selects[i]);
        }
    });
}());
