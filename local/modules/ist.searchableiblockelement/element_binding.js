(function () {
    'use strict';

    function each(list, callback) {
        for (var i = 0; i < list.length; i++) callback(list[i], i);
    }

    function init(root) {
        if (root.getAttribute('data-sie-ready') === 'Y') return;
        root.setAttribute('data-sie-ready', 'Y');

        var endpoint = root.getAttribute('data-endpoint');
        var fieldId = root.getAttribute('data-field-id');
        var multiple = root.getAttribute('data-multiple') === 'Y';
        var showId = root.getAttribute('data-show-id') === 'Y';
        var button = root.querySelector('.sie-select');
        var dropdown = root.querySelector('.sie-dropdown');
        var input = root.querySelector('.sie-search');
        var results = root.querySelector('.sie-results');
        var status = root.querySelector('.sie-status');
        var timer = null, xhr = null, requestNo = 0, opened = false;

        function selectedInputs() { return root.querySelectorAll('.sie-value'); }
        function selectedIds() {
            var ids = {};
            each(selectedInputs(), function (el) { if (el.value) ids[el.value] = true; });
            return ids;
        }
        function updateCaption() {
            var labels = [];
            each(selectedInputs(), function (el) {
                var label = el.getAttribute('data-label');
                if (label) labels.push(label);
            });
            button.textContent = labels.length ? labels.join(', ') : root.getAttribute('data-placeholder');
            var caret = document.createElement('span');
            caret.className = 'sie-caret';
            caret.setAttribute('aria-hidden', 'true');
            button.appendChild(caret);
        }
        function close() {
            dropdown.hidden = true;
            button.setAttribute('aria-expanded', 'false');
            opened = false;
        }
        function clearResults() {
            while (results.firstChild) results.removeChild(results.firstChild);
        }
        function render(items) {
            clearResults();
            var chosen = selectedIds();
            var count = 0;
            each(items, function (item) {
                if (!item || !item.id) return;
                count++;
                var option = document.createElement('button');
                option.type = 'button';
                option.className = 'sie-option';
                option.setAttribute('role', 'option');
                option.setAttribute('aria-selected', chosen[String(item.id)] ? 'true' : 'false');
                option.setAttribute('data-id', item.id);
                option._sieItem = item;
                option.textContent = (showId ? '[' + item.id + '] ' : '') + item.name;
                if (chosen[String(item.id)]) option.className += ' is-selected';
                results.appendChild(option);
            });
            status.textContent = count ? '' : 'Элементы не найдены';
        }
        function search(query) {
            if (xhr) xhr.abort();
            var current = ++requestNo;
            status.textContent = 'Загрузка...';
            clearResults();
            var request = new XMLHttpRequest();
            xhr = request;
            request.open('GET', endpoint + '?field_id=' + encodeURIComponent(fieldId) +
                '&q=' + encodeURIComponent(query) + '&sessid=' +
                encodeURIComponent(root.getAttribute('data-sessid') || ''), true);
            request.onreadystatechange = function () {
                if (request.readyState !== 4 || current !== requestNo) return;
                if (request.status < 200 || request.status >= 300) {
                    status.textContent = 'Не удалось загрузить элементы';
                    return;
                }
                try {
                    var responseText = request.responseText.replace(/^\uFEFF/, '').replace(/^\s+/, '');
                    var data = JSON.parse(responseText);
                    if (data.error) { status.textContent = data.error; return; }
                    render(data.items || []);
                } catch (e) {
                    status.textContent = 'Некорректный ответ сервера (HTTP ' + request.status + ').';
                    if (window.console && window.console.error) window.console.error('Ответ AJAX модуля ist.searchableiblockelement:', request.responseText);
                }
            };
            request.send(null);
        }
        function open() {
            if (opened) return;
            opened = true;
            dropdown.hidden = false;
            button.setAttribute('aria-expanded', 'true');
            input.value = '';
            search('');
            input.focus();
        }
        function hideEditLinks() {
            var links = root.querySelector('.sie-edit-links');
            if (links) links.style.display = 'none';
        }

        function clearSelection() {
            hideEditLinks();
            if (multiple) {
                each(selectedInputs(), function (el) {
                    if (el.parentNode) el.parentNode.removeChild(el);
                });
            } else {
                var hiddenSingle = root.querySelector('.sie-value');
                if (hiddenSingle) {
                    hiddenSingle.value = '';
                    hiddenSingle.setAttribute('data-label', '');
                }
            }
            updateCaption();
            close();
        }

        function choose(item) {
            hideEditLinks();
            var existing = selectedInputs(), found = false;
            each(existing, function (el) {
                if (el.value === String(item.id)) found = true;
            });
            if (multiple) {
                if (found) {
                    each(existing, function (el) {
                        if (el.value === String(item.id)) el.parentNode.removeChild(el);
                    });
                } else {
                    var hidden = document.createElement('input');
                    hidden.type = 'hidden';
                    hidden.className = 'sie-value';
                    hidden.name = existing.length ? existing[0].name : root.getAttribute('data-name');
                    hidden.value = item.id;
                    hidden.setAttribute('data-label', (showId ? '[' + item.id + '] ' : '') + item.name);
                    root.insertBefore(hidden, button);
                }
                updateCaption();
                search(input.value.replace(/^\s+|\s+$/g, ''));
            } else {
                var hiddenSingle = root.querySelector('.sie-value');
                hiddenSingle.value = item.id;
                hiddenSingle.setAttribute('data-label', (showId ? '[' + item.id + '] ' : '') + item.name);
                updateCaption();
                close();
            }
        }

        // Подписи выбранных значений передаются из PHP в data-label.
        var clearButton = root.querySelector('.sie-clear-choice');
        if (clearButton) {
            clearButton.addEventListener('click', clearSelection);
        }
        button.addEventListener('click', function () { if (opened) close(); else open(); });
        input.addEventListener('input', function () {
            if (timer) window.clearTimeout(timer);
            timer = window.setTimeout(function () {
                var query = input.value.replace(/^\s+|\s+$/g, '');
                if (query.length && query.length < 2) {
                    clearResults();
                    status.textContent = 'Введите не менее двух символов.';
                    return;
                }
                search(query);
            }, 250);
        });
        results.addEventListener('click', function (event) {
            var target = event.target;
            while (target && target !== results && !target.classList.contains('sie-option')) target = target.parentNode;
            if (target && target._sieItem) choose(target._sieItem);
        });
        input.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') { close(); button.focus(); }
        });
        document.addEventListener('click', function (event) {
            if (!root.contains(event.target)) close();
        });
    }

    function ready() {
        var fields = document.querySelectorAll('.searchable-iblock-element');
        each(fields, init);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
    else ready();
}());
