// 1. Поиск элементов и создание переменных
const fromInput = document.getElementById('from');
const toInput = document.getElementById('to');
const calcButton = document.getElementById('calc');
const submitButton = document.getElementById('submit');

const distanceValue = document.getElementById('distanceValue');
const durationValue = document.getElementById('durationValue');
const rateValue = document.getElementById('rateValue');
const totalValue = document.getElementById('totalValue');

const orderForm = document.getElementById('orderForm');
const nameInput = document.getElementById('customerName');
const phoneInput = document.getElementById('customerPhone');
const commentInput = document.getElementById('comment');
const orderSuccessBlock = document.getElementById('orderSuccess');
const orderIdValue = document.getElementById('orderId');

const sizes = document.querySelectorAll('.main-size-card');
const speeds = document.querySelectorAll('.main-speed-card');

// 2. Переменные для карты и расчетов
let map;
let mapRoute;
let calculation;

const RATES = {xs: 9, s: 13, m: 20, l: 27, xl: 35, max: 70};
const MIN_BY_SIZE = {xs: 149, s: 199, m: 249, l: 349, xl: 499, max: 999};

// Вспомогательные функции
function renderInfo(info = null) {
    distanceValue.textContent = info ? info['distanceText'] : '—';
    durationValue.textContent = info ? info['durationText'] : '—';
    rateValue.textContent = info ? info['rateText'] : '—';
    totalValue.textContent = info ? info['totalText'] + ' ₽' : '—';
}

function failedCalculation() {
    calculation = null;
    renderInfo();
    alert('Не удалось построить маршрут. Проверьте адреса и выбранные параметры.');
    submitButton.disabled = true;
}

// Инициализация карты и логики
ymaps.ready(() => {
    // Создаем карту
    map = new ymaps.Map('map', {
        center: [55.751244, 37.618423],
        zoom: 5,
        controls: [] // Убираем стандартные контролы, чтобы добавить их справа
    });

    // Добавляем кнопки приближения справа
    map.controls.add('zoomControl', { size: 'small', position: { right: 20, bottom: 100 } });

    // Подключаем подсказки адресов
    new ymaps.SuggestView('from');
    new ymaps.SuggestView('to');

    renderInfo(); // Вывод пустого состояния

    // Логика выбора размера посылки и скорости доставки
    [sizes, speeds].forEach(group => {
        group.forEach(element => {
            element.addEventListener('click', () => {
                group.forEach((c) => c.classList.toggle('is-active', c.dataset.value === element.dataset.value));
                renderInfo(); // Сброс расчета при изменениях
            })
        });
    });

    // Дизейблим кнопку Рассчитать если одного или двух значений нет
    [fromInput, toInput].forEach((input) => {
        input.addEventListener('change', () => {
            calcButton.disabled = !(fromInput.value && toInput.value);
            renderInfo(); // Сброс расчета при изменениях адреса
        });
    });

    // Основной расчет: строим маршрут и считаем стоимость
    calcButton.addEventListener('click', () => {
        if (mapRoute) {
            map.geoObjects.remove(mapRoute);
            mapRoute = null;
        }

        mapRoute = new ymaps.multiRouter.MultiRoute({referencePoints: [fromInput.value, toInput.value]}, {boundsAutoApply: false});
        map.geoObjects.add(mapRoute);

        mapRoute.model.events.add('requestsuccess', () => {
            try {
                const activeRoute = mapRoute.getActiveRoute();
                if (!activeRoute) {
                    return failedCalculation();
                }

                const km = activeRoute.properties.get('distance').value / 1000;
                const size = document.querySelector('.main-size-card.is-active').dataset.value;
                
                let total = Math.max(MIN_BY_SIZE[size], Math.ceil(km * RATES[size]));
                let duration = Math.min(30, 1 + Math.ceil(km / 80));

                const speed = document.querySelector('.main-speed-card.is-active').dataset.value;
                if (speed === 'fast') {
                    total = Math.ceil(total * 1.15);
                    duration = Math.ceil(duration - (duration * 0.30));
                }

                calculation = {
                    from: fromInput.value,
                    to: toInput.value,
                    size: size,
                    speed: speed,
                    distance: km.toFixed(1),
                    duration: duration,
                    rate: RATES[size],
                    total: total
                };

                renderInfo({
                    distanceText: `${calculation.distance} км`,
                    durationText: `${calculation.duration} дн.`,
                    rateText: `${calculation.rate} ₽/км`,
                    totalText: calculation.total
                });

                submitButton.disabled = false;
                
                // Центрируем камеру так, чтобы было видно весь маршрут
                map.setBounds(mapRoute.getBounds(), {checkZoomRange: true, zoomMargin: 30});
            } catch (err) {
                failedCalculation();
            }
        });

        mapRoute.model.events.add('requestfail', failedCalculation);
    });

    // Отправка заявки
    submitButton.addEventListener('click', async () => {
        if (!calculation) {
            alert('Сначала рассчитайте стоимость, чтобы оформить заявку.');
            return;
        }

        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        const comment = commentInput.value.trim();

        if (!name) {
            alert('Введите имя');
            return;
        }
        if (!phone) {
            alert('Введите корректный телефон (минимум 10 цифр)');
            return;
        }

        const payload = {
            id: Math.floor(Math.random() * (100000 - 10000 + 1)) + 10000,
            customer: {name, phone, comment},
            createdAt: new Date().toISOString()
        };
        console.log('Заказ: ' + payload.id, payload);
        orderIdValue.textContent = payload.id;

        orderForm.style.display = 'none';
        orderSuccessBlock.classList.add('is-visible');
    });
});