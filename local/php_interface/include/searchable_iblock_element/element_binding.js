(function () {
    'use strict';

    function ready(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    function init(root) {
        if (root.getAttribute('data-sie-ready') === 'Y') {
            return;
        }
        root.setAttribute('data-sie-ready', 'Y');

        var fieldId = root.getAttribute('data-field-id');
        var endpoint = root.getAttribute('data-endpoint');
        var multiple = root.getAttribute('data-multiple') === 'Y';
        var showId = root.getAttribute('data-show-id') === 'Y';
        var selected = root.querySelector('.sie-selected');
        var emptyValue = root.querySelector('.sie-empty-value');
        var input = root.querySelector('.sie-search');
        var results = root.querySelector('.sie-results');
        var status = root.querySelector('.sie-status');
        var xhr = null;
        var timer = null;
        var requestNo = 0;
        var activeIndex = -1;

        if (!input) {
            return;
        }

        function chips() {
            return selected.querySelectorAll('.sie-chip');
        }

        function hasId(id) {
            var all = chips();
            for (var i = 0; i < all.length; i++) {
                if (all[i].getAttribute('data-id') === String(id)) {
                    return true;
                }
            }
            return false;
        }

        function clearResults() {
            while (results.firstChild) {
                results.removeChild(results.firstChild);
            }
            activeIndex = -1;
        }

        function addItem(item) {
            if (!item || !item.id || hasId(item.id)) {
                return;
            }
            if (!multiple) {
                var previous = chips();
                for (var p = 0; p < previous.length; p++) {
                    selected.removeChild(previous[p]);
                }
            }
            var chip = document.createElement('span');
            chip.className = 'sie-chip';
            chip.setAttribute('data-id', item.id);

            var caption = document.createElement('span');
            caption.className = 'sie-chip-title';
            caption.textContent = (showId ? '[' + item.id + '] ' : '') + item.name;
            chip.appendChild(caption);

            var remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'sie-remove';
            remove.setAttribute('aria-label', 'Удалить');
            remove.innerHTML = '&times;';
            chip.appendChild(remove);

            if (multiple) {
                var hidden = document.createElement('input');
                hidden.type = 'hidden';
                hidden.name = emptyValue.name;
                hidden.value = item.id;
                chip.appendChild(hidden);
            } else {
                emptyValue.value = item.id;
            }
            selected.appendChild(chip);
            input.value = '';
            clearResults();
            status.textContent = '';
            if (!multiple) {
                input.focus();
            }
        }

        function render(items) {
            clearResults();
            if (!items.length) {
                status.textContent = 'Ничего не найдено';
                return;
            }
            status.textContent = '';
            for (var i = 0; i < items.length; i++) {
                if (hasId(items[i].id)) {
                    continue;
                }
                var option = document.createElement('button');
                option.type = 'button';
                option.className = 'sie-option';
                option.setAttribute('role', 'option');
                option.setAttribute('data-index', i);
                option._sieItem = items[i];
                option.textContent = (showId ? '[' + items[i].id + '] ' : '') + items[i].name;
                results.appendChild(option);
            }
            if (!results.firstChild) {
                status.textContent = 'Все найденные элементы уже выбраны';
            }
        }

        function search() {
            var query = input.value.replace(/^\s+|\s+$/g, '');
            clearResults();
            if (query.length < 2) {
                status.textContent = '';
                return;
            }
            if (xhr) {
                xhr.abort();
            }
            var current = ++requestNo;
            status.textContent = 'Поиск…';
            xhr = new XMLHttpRequest();
            xhr.open('GET', endpoint + '?field_id=' + encodeURIComponent(fieldId) +
                '&q=' + encodeURIComponent(query) + '&sessid=' + encodeURIComponent(root.getAttribute('data-sessid') || ''), true);
            xhr.onreadystatechange = function () {
                if (xhr.readyState !== 4 || current !== requestNo) {
                    return;
                }
                if (xhr.status < 200 || xhr.status >= 300) {
                    status.textContent = 'Ошибка поиска';
                    return;
                }
                try {
                    var data = JSON.parse(xhr.responseText);
                    if (data.error) {
                        status.textContent = data.error;
                        return;
                    }
                    render(data.items || []);
                } catch (e) {
                    status.textContent = 'Некорректный ответ сервера';
                }
            };
            xhr.send(null);
        }

        input.addEventListener('input', function () {
            if (timer) {
                window.clearTimeout(timer);
            }
            timer = window.setTimeout(search, 250);
        });

        results.addEventListener('click', function (event) {
            var target = event.target;
            while (target && target !== results && !target.classList.contains('sie-option')) {
                target = target.parentNode;
            }
            if (target && target._sieItem) {
                addItem(target._sieItem);
            }
        });

        selected.addEventListener('click', function (event) {
            if (event.target.classList.contains('sie-remove')) {
                var chip = event.target.parentNode;
                selected.removeChild(chip);
                if (!multiple) {
                    emptyValue.value = '';
                }
            }
        });

        input.addEventListener('keydown', function (event) {
            var options = results.querySelectorAll('.sie-option');
            if (event.key === 'ArrowDown' && options.length) {
                event.preventDefault();
                activeIndex = Math.min(activeIndex + 1, options.length - 1);
                for (var i = 0; i < options.length; i++) {
                    options[i].classList.toggle('is-active', i === activeIndex);
                }
            } else if (event.key === 'ArrowUp' && options.length) {
                event.preventDefault();
                activeIndex = Math.max(activeIndex - 1, 0);
                for (var j = 0; j < options.length; j++) {
                    options[j].classList.toggle('is-active', j === activeIndex);
                }
            } else if (event.key === 'Enter' && activeIndex >= 0 && options[activeIndex]) {
                event.preventDefault();
                addItem(options[activeIndex]._sieItem);
            } else if (event.key === 'Escape') {
                clearResults();
                status.textContent = '';
            }
        });

        document.addEventListener('click', function (event) {
            if (!root.contains(event.target)) {
                clearResults();
            }
        });
    }

    ready(function () {
        var fields = document.querySelectorAll('.searchable-iblock-element');
        for (var i = 0; i < fields.length; i++) {
            init(fields[i]);
        }
    });
}());
