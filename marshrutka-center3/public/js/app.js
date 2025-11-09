class MarshrutkaApp {
    constructor() {
        this.apiBase = 'http://localhost:5000/api';
        this.currentUser = null;
        this.routes = [];
        this.bookings = [];
        this.vehicles = [];
        this.users = [];
        this.allRoutes = [];
        this.allBookings = [];

        // Инициализация менеджеров
        this.authManager = new AuthManager(this);
        this.bookingManager = new BookingManager(this);
        this.routeManager = new RouteManager(this);
        this.vehicleManager = new VehicleManager(this);
        this.userManager = new UserManager(this);
        this.uiManager = new UIManager(this);
        this.reviewManager = new ReviewManager(this);

        this.init();
    }

    init() {
        this.bindEvents();
        this.authManager.checkAuth();
    }

    bindEvents() {
        // Навигация авторизации
        document.getElementById('show-register').addEventListener('click', (e) => {
            e.preventDefault();
            this.uiManager.showPage('register-page');
        });

        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            this.uiManager.showPage('login-page');
        });

        // Формы
        document.getElementById('login-form').addEventListener('submit', (e) => this.authManager.handleLogin(e));
        document.getElementById('register-form').addEventListener('submit', (e) => this.authManager.handleRegister(e));
        document.getElementById('logout-btn').addEventListener('click', () => this.authManager.handleLogout());

        // Навигация в дашборде
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.uiManager.showSection(e.target.getAttribute('data-page'));
            });
        });

        // Модальное окно бронирования
        document.getElementById('booking-form').addEventListener('submit', (e) => this.bookingManager.handleBooking(e));
        document.getElementById('booking-seats').addEventListener('input', () => this.bookingManager.updateTotalPrice());

        // Поиск и фильтры
        document.getElementById('route-search').addEventListener('input', (e) => {
            this.routeManager.filterRoutes(e.target.value);
        });

        document.getElementById('routes-management-search').addEventListener('input', (e) => {
            this.routeManager.filterManagementRoutes(e.target.value);
        });

        document.getElementById('filter-btn').addEventListener('click', () => this.routeManager.showFilters());

        // Пользователи
        document.getElementById('user-role-filter').addEventListener('change', (e) => {
            this.userManager.filterUsersByRole(e.target.value);
        });

        document.getElementById('reset-user-filter').addEventListener('click', () => {
            document.getElementById('user-role-filter').value = '';
            this.userManager.filterUsersByRole('');
        });

        // Автомобили
        document.getElementById('vehicle-form').addEventListener('submit', (e) => this.vehicleManager.handleAddVehicle(e));

        // Фильтры для "Моих поездок"
        document.getElementById('booking-status-filter')?.addEventListener('change', (e) => {
            this.bookingManager.filterMyBookings();
        });

        document.getElementById('booking-sort-filter')?.addEventListener('change', (e) => {
            this.bookingManager.filterMyBookings();
        });

        document.getElementById('reset-filters-bookings')?.addEventListener('click', () => {
            this.bookingManager.resetBookingFilters();
        });

        // Фильтр для "Управления заказами"
        document.getElementById('all-bookings-status-filter')?.addEventListener('change', (e) => {
            this.bookingManager.filterAllBookings();
        });

        // Отчеты
        document.getElementById('generate-report-btn').addEventListener('click', () => this.loadReports());

        // Закрытие модальных окон
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) modal.classList.remove('active');
            });
        });

        // Обработчики для кнопок управления
        this.setupRoleBasedUI();
    }

    setupRoleBasedUI() {
        console.log('🎯 Настройка UI для роли:', this.currentUser?.role);

        const addVehicleBtn = document.getElementById('add-vehicle-btn');
        if (addVehicleBtn) {
            addVehicleBtn.addEventListener('click', () => {
                document.getElementById('add-vehicle-modal').classList.add('active');
            });
        }

        const addRouteBtn = document.getElementById('add-route-btn');
        if (addRouteBtn) {
            addRouteBtn.addEventListener('click', () => {
                this.routeManager.showRouteModal();
            });
        }

        const addUserBtn = document.getElementById('add-user-btn');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.userManager.showAddUserModal());
        }
    }

    async loadInitialData() {
        console.log('🚀 Начало загрузки данных для роли:', this.currentUser.role);

        await this.routeManager.loadRoutes();

        if (this.currentUser.role === 'passenger') {
            console.log('👤 Загрузка данных для пассажира');
            await this.bookingManager.loadMyBookings();
        }

        if (this.currentUser.role === 'dispatcher' || this.currentUser.role === 'admin') {
            console.log('📋 Загрузка данных для диспетчера/админа');
            await this.bookingManager.loadAllBookings();
            await this.vehicleManager.loadVehicles();
        }

        if (this.currentUser.role === 'admin') {
            console.log('👑 Загрузка данных для администратора');
            await this.userManager.loadUsers();
            await this.loadReports();
        }

        console.log('✅ Все данные загружены');
    }

    async loadReports() {
        try {
            console.log('📊 Загрузка отчетов...');
            const startDate = document.getElementById('report-start-date')?.value;
            const endDate = document.getElementById('report-end-date')?.value;

            let url = `${this.apiBase}/reports/statistics`;
            const params = new URLSearchParams();
            if (startDate) params.append('startDate', startDate);
            if (endDate) params.append('endDate', endDate);

            if (params.toString()) {
                url += `?${params.toString()}`;
            }

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                const stats = await response.json();
                console.log('✅ Статистика загружена:', stats);
                this.displayReports(stats);
            } else {
                const error = await response.json();
                console.error('❌ Ошибка загрузки отчетов:', error);
                this.uiManager.showNotification('Ошибка загрузки отчетов: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при загрузке отчетов:', error);
            this.uiManager.showNotification('Ошибка загрузки отчетов', 'error');
        }
    }

    displayReports(stats) {
        const container = document.getElementById('reports-content');
        if (!container) return;

        container.innerHTML = `
            <div class="report-card">
                <div class="report-value">${stats.totalBookings || 0}</div>
                <div class="report-label">Всего бронирований</div>
            </div>
            <div class="report-card">
                <div class="report-value">${stats.completedTrips || 0}</div>
                <div class="report-label">Завершенных поездок</div>
            </div>
            <div class="report-card">
                <div class="report-value">${stats.totalRevenue || 0} ₽</div>
                <div class="report-label">Общий доход</div>
            </div>
            <div class="report-card">
                <div class="report-value">${stats.averageRating || 0}</div>
                <div class="report-label">Средний рейтинг</div>
            </div>
        `;
    }

    getRoleText(role) {
        const roles = {
            'passenger': 'Пассажир',
            'dispatcher': 'Диспетчер',
            'admin': 'Администратор',
            'driver': 'Водитель'
        };
        return roles[role] || role;
    }
}
class AuthManager {
    constructor(app) {
        this.app = app;
    }

    async checkAuth() {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const response = await fetch(`${this.app.apiBase}/auth/me`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    this.app.currentUser = data.user;
                    this.app.uiManager.showDashboard();
                    this.app.routeManager.loadRoutes();
                } else {
                    this.app.uiManager.showAuth();
                }
            } catch (error) {
                this.app.uiManager.showAuth();
            }
        } else {
            this.app.uiManager.showAuth();
        }
    }

    async handleLogin(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            email: formData.get('email'),
            password: formData.get('password')
        };

        try {
            const response = await fetch(`${this.app.apiBase}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                localStorage.setItem('token', result.token);
                this.app.currentUser = result.user;
                this.app.uiManager.showDashboard();
                this.app.routeManager.loadRoutes();
                this.app.uiManager.showNotification('Успешный вход!', 'success');
            } else {
                this.app.uiManager.showNotification(result.message || 'Ошибка входа', 'error');
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        const formData = new FormData(e.target);

        if (formData.get('password') !== formData.get('confirmPassword')) {
            this.app.uiManager.showNotification('Пароли не совпадают', 'error');
            return;
        }

        const data = {
            email: formData.get('email'),
            password: formData.get('password'),
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            phone: formData.get('phone')
        };

        try {
            const response = await fetch(`${this.app.apiBase}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.app.uiManager.showNotification('Регистрация успешна! Теперь войдите в систему.', 'success');
                this.app.uiManager.showPage('login-page');
                e.target.reset();
            } else {
                this.app.uiManager.showNotification(result.message || 'Ошибка регистрации', 'error');
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    handleLogout() {
        localStorage.removeItem('token');
        this.app.currentUser = null;
        this.app.uiManager.showAuth();
        this.app.uiManager.showNotification('Вы вышли из системы', 'info');
    }
}
class BookingManager {
    constructor(app) {
        this.app = app;
        this.currentBookingRoute = null;
    }

    async loadMyBookings() {
        try {
            console.log('🔄 Загрузка моих поездок...');
            const response = await fetch(`${this.app.apiBase}/bookings/my-bookings`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.bookings = await response.json();
                console.log(`✅ Загружено поездок: ${this.app.bookings.length}`);
                this.filterMyBookings();
            } else {
                throw new Error('Ошибка загрузки поездок');
            }
        } catch (error) {
            console.error('❌ Ошибка загрузки поездок:', error);
            this.app.uiManager.showNotification('Ошибка загрузки поездок', 'error');
        }
    }

    async loadAllBookings() {
        try {
            console.log('🔄 Загрузка всех заказов...');
            const response = await fetch(`${this.app.apiBase}/bookings`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('📞 Статус ответа заказов:', response.status);

            if (response.ok) {
                this.app.allBookings = await response.json();
                console.log(`✅ Загружено заказов: ${this.app.allBookings.length}`);
                this.displayAllBookings();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка загрузки заказов:', error);
                this.app.uiManager.showNotification('Ошибка загрузки заказов', 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при загрузке заказов:', error);
            this.app.uiManager.showNotification('Ошибка загрузки заказов', 'error');
        }
    }

    filterMyBookings() {
        if (!this.app.bookings || this.app.bookings.length === 0) return;

        const statusFilter = document.getElementById('booking-status-filter')?.value || '';
        const sortFilter = document.getElementById('booking-sort-filter')?.value || 'date_desc';

        let filteredBookings = [...this.app.bookings];

        // Фильтрация по статусу
        if (statusFilter) {
            filteredBookings = filteredBookings.filter(booking => booking.status === statusFilter);
        }

        // Сортировка
        filteredBookings.sort((a, b) => {
            const dateA = new Date(a.booking_date || a.bookingDate);
            const dateB = new Date(b.booking_date || b.bookingDate);
            const priceA = a.total_price || a.totalPrice || 0;
            const priceB = b.total_price || b.totalPrice || 0;

            switch (sortFilter) {
                case 'date_asc':
                    return dateA - dateB;
                case 'price_desc':
                    return priceB - priceA;
                case 'price_asc':
                    return priceA - priceB;
                case 'date_desc':
                default:
                    return dateB - dateA;
            }
        });

        this.displayFilteredBookings(filteredBookings, statusFilter);
    }

    filterAllBookings() {
        if (!this.app.allBookings || this.app.allBookings.length === 0) return;

        const statusFilter = document.getElementById('all-bookings-status-filter')?.value || '';

        let filteredBookings = [...this.app.allBookings];

        // Фильтрация по статусу
        if (statusFilter) {
            filteredBookings = filteredBookings.filter(booking => booking.status === statusFilter);
        }

        this.displayFilteredAllBookings(filteredBookings, statusFilter);
    }

    displayFilteredBookings(bookings, statusFilter = '') {
        const container = document.getElementById('my-bookings-list');
        const counter = document.getElementById('bookings-counter');
        const filterInfo = document.getElementById('filter-info');

        if (!container) return;

        container.innerHTML = '';

        // Обновляем информацию о фильтре
        if (filterInfo) {
            const statusTexts = {
                '': 'Все поездки',
                'pending': 'Ожидающие подтверждения',
                'confirmed': 'Подтвержденные поездки',
                'assigned': 'Поездки с назначенным водителем',
                'in_progress': 'Поездки в пути',
                'completed': 'Завершенные поездки',
                'cancelled': 'Отмененные поездки'
            };
            filterInfo.textContent = statusTexts[statusFilter] || 'Все поездки';
        }

        if (bookings.length === 0) {
            let message = 'Поездки не найдены';

            if (statusFilter) {
                const statusTexts = {
                    'pending': 'ожидающие подтверждения',
                    'confirmed': 'подтвержденные',
                    'assigned': 'с назначенным водителем',
                    'in_progress': 'в пути',
                    'completed': 'завершенные',
                    'cancelled': 'отмененные'
                };
                message = `Поездки со статусом "${statusTexts[statusFilter]}" не найдены`;
            }

            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    <div style="font-size: 3rem; margin-bottom: 16px;">🚐</div>
                    <h3 style="margin-bottom: 8px; color: var(--text-primary);">${message}</h3>
                    <p>Попробуйте изменить параметры фильтрации</p>
                </div>
            `;
        } else {
            bookings.forEach(booking => {
                const bookingElement = this.createBookingCard(booking);
                container.appendChild(bookingElement);
            });
        }

        // Обновляем счетчик
        if (counter) {
            counter.textContent = bookings.length;
            const totalCount = this.app.bookings.length;
            if (bookings.length < totalCount && statusFilter) {
                counter.textContent = `${bookings.length} из ${totalCount}`;
            }
        }
    }

    displayFilteredAllBookings(bookings, statusFilter = '') {
        const container = document.getElementById('bookings-management-list');
        if (!container) return;

        container.innerHTML = '';

        if (bookings.length === 0) {
            let message = 'Заказы не найдены';

            if (statusFilter) {
                const statusTexts = {
                    'pending': 'ожидающие подтверждения',
                    'confirmed': 'подтвержденные',
                    'assigned': 'с назначенным водителем',
                    'in_progress': 'в пути',
                    'completed': 'завершенные',
                    'cancelled': 'отмененные'
                };
                message = `Заказы со статусом "${statusTexts[statusFilter]}" не найдены`;
            }

            container.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    <div style="font-size: 3rem; margin-bottom: 16px;">📋</div>
                    <h3 style="margin-bottom: 8px; color: var(--text-primary);">${message}</h3>
                    <p>Попробуйте изменить параметры фильтрации</p>
                </div>
            `;
        } else {
            bookings.forEach(booking => {
                const bookingElement = this.createDispatcherBookingCard(booking);
                container.appendChild(bookingElement);
            });
        }
    }

    displayAllBookings() {
        this.displayFilteredAllBookings(this.app.allBookings);
    }

    displayMyBookings() {
        this.displayFilteredBookings(this.app.bookings);
    }

    resetBookingFilters() {
        document.getElementById('booking-status-filter').value = '';
        document.getElementById('booking-sort-filter').value = 'date_desc';
        this.displayMyBookings();
        this.app.uiManager.showNotification('Фильтры сброшены', 'info');
    }

    createBookingCard(booking) {
        const div = document.createElement('div');
        div.className = `booking-card status-${booking.status}`;

        const statusTexts = {
            'pending': 'Ожидание',
            'confirmed': 'Подтверждено',
            'assigned': 'Назначен водитель',
            'in_progress': 'В пути',
            'completed': 'Завершено',
            'cancelled': 'Отменено'
        };

        const totalPrice = booking.total_price || booking.totalPrice || 0;
        const bookingDate = booking.booking_date || booking.bookingDate;
        const departureTime = booking.departure_time || booking.departureTime;

        // Функция для отображения звезд рейтинга
        const renderStars = (rating) => {
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                stars += i <= rating ?
                    '<span class="star-filled">★</span>' :
                    '<span class="star-empty">★</span>';
            }
            return stars;
        };

        div.innerHTML = `
            <div class="booking-header">
                <h4>${booking.route?.name || 'Маршрут не указан'}</h4>
                <span class="booking-status">${statusTexts[booking.status] || booking.status}</span>
            </div>
            <div class="booking-details">
                <p><strong>Дата:</strong> ${new Date(bookingDate).toLocaleDateString()}</p>
                <p><strong>Время:</strong> ${departureTime || 'Не указано'}</p>
                <p><strong>Мест:</strong> ${booking.seats || 0}</p>
                <p><strong>Цена:</strong> ${totalPrice} ₽</p>
                ${booking.driver ? `
                    <p><strong>Водитель:</strong> ${booking.driver.first_name || ''} ${booking.driver.last_name || ''}</p>
                ` : ''}
                ${booking.vehicle ? `
                    <p><strong>Автомобиль:</strong> ${booking.vehicle.model || ''} (${booking.vehicle.license_plate || ''})</p>
                ` : ''}
            </div>
            ${booking.rating ? `
                <div class="booking-review">
                    <div class="review-header">
                        <div class="review-rating">
                            ${renderStars(booking.rating)}
                            <span>${booking.rating}/5</span>
                        </div>
                    </div>
                    ${booking.review_comment || booking.reviewComment ? `
                        <p class="review-comment">${booking.review_comment || booking.reviewComment}</p>
                    ` : ''}
                </div>
            ` : ''}
            <div class="booking-actions">
                ${booking.status === 'pending' ? `
                    <button class="btn btn-outline btn-cancel" data-booking-id="${booking.id}">Отменить</button>
                ` : ''}
                ${booking.status === 'completed' && !booking.rating ? `
                    <button class="btn btn-review btn-review" data-booking-id="${booking.id}">Оставить отзыв</button>
                ` : ''}
            </div>
        `;

        // Обработчики действий
        if (booking.status === 'pending') {
            div.querySelector('.btn-cancel').addEventListener('click', (e) => {
                this.cancelBooking(booking.id);
            });
        }

        if (booking.status === 'completed' && !booking.rating) {
            div.querySelector('.btn-review').addEventListener('click', (e) => {
                this.app.reviewManager.showReviewModal(booking.id);
            });
        }

        return div;
    }

    createDispatcherBookingCard(booking) {
        const div = document.createElement('div');
        div.className = `booking-card status-${booking.status}`;

        const statusTexts = {
            'pending': 'Ожидание',
            'confirmed': 'Подтверждено',
            'assigned': 'Назначен водитель',
            'in_progress': 'В пути',
            'completed': 'Завершено',
            'cancelled': 'Отменено'
        };

        const totalPrice = booking.total_price || booking.totalPrice || 0;
        const bookingDate = booking.booking_date || booking.bookingDate;
        const departureTime = booking.departure_time || booking.departureTime;

        div.innerHTML = `
            <div class="booking-header">
                <h4>${booking.route?.name || 'Маршрут не указан'}</h4>
                <span class="booking-status">${statusTexts[booking.status] || booking.status}</span>
            </div>
            <div class="booking-details">
                <p><strong>Пассажир:</strong> ${booking.passenger?.first_name || ''} ${booking.passenger?.last_name || ''}</p>
                <p><strong>Телефон:</strong> ${booking.passenger?.phone || 'Не указан'}</p>
                <p><strong>Дата:</strong> ${new Date(bookingDate).toLocaleDateString()}</p>
                <p><strong>Время:</strong> ${departureTime || 'Не указано'}</p>
                <p><strong>Мест:</strong> ${booking.seats || 0}</p>
                <p><strong>Цена:</strong> ${totalPrice} ₽</p>
                ${booking.driver ? `
                    <p><strong>Водитель:</strong> ${booking.driver.first_name || ''} ${booking.driver.last_name || ''}</p>
                ` : ''}
                ${booking.vehicle ? `
                    <p><strong>Автомобиль:</strong> ${booking.vehicle.model || ''} (${booking.vehicle.license_plate || ''})</p>
                ` : ''}
            </div>
            <div class="booking-actions">
                ${booking.status === 'pending' ? `
                    <button class="btn btn-primary btn-confirm" data-booking-id="${booking.id}">Подтвердить</button>
                ` : ''}
                ${booking.status === 'confirmed' ? `
                    <button class="btn btn-primary btn-assign" data-booking-id="${booking.id}">Назначить водителя</button>
                ` : ''}
                ${booking.rating ? `
                    <div class="booking-review">
                        <div class="rating">⭐ ${booking.rating}/5</div>
                        ${booking.review_comment || booking.reviewComment ? `<p>${booking.review_comment || booking.reviewComment}</p>` : ''}
                    </div>
                ` : ''}
            </div>
        `;

        // Обработчики действий диспетчера
        if (booking.status === 'pending') {
            div.querySelector('.btn-confirm').addEventListener('click', () => {
                this.confirmBooking(booking.id);
            });
        }

        if (booking.status === 'confirmed') {
            div.querySelector('.btn-assign').addEventListener('click', () => {
                this.showAssignmentModal(booking.id);
            });
        }

        return div;
    }

    async cancelBooking(bookingId) {
        const confirmed = await this.app.uiManager.showConfirmationModal(
            '❌ Подтверждение отмены',
            'Вы уверены, что хотите отменить это бронирование?<br><strong>Это действие нельзя отменить.</strong>',
            'Да, отменить',
            'Нет, оставить'
        );

        if (!confirmed) return;

        try {
            console.log('❌ Отправка запроса на отмену бронирования:', bookingId);

            const response = await fetch(`${this.app.apiBase}/bookings/${bookingId}/cancel`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('📞 Статус ответа отмены:', response.status);

            if (response.ok) {
                const result = await response.json();
                console.log('✅ Бронирование отменено:', result);
                this.app.uiManager.showNotification('Бронирование отменено', 'success');
                this.loadMyBookings();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка отмены бронирования:', error);
                this.app.uiManager.showNotification('Ошибка отмены: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при отмене:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async confirmBooking(bookingId) {
        try {
            console.log('✅ Подтверждение бронирования:', bookingId);

            const response = await fetch(`${this.app.apiBase}/bookings/${bookingId}/confirm`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('📞 Статус ответа подтверждения:', response.status);

            if (response.ok) {
                this.app.uiManager.showNotification('Бронирование подтверждено', 'success');
                this.loadAllBookings();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка подтверждения:', error);
                this.app.uiManager.showNotification('Ошибка подтверждения: ' + (error.message || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при подтверждении:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async showAssignmentModal(bookingId) {
        try {
            console.log('🚗 Открытие модального окна назначения для бронирования:', bookingId);

            const [driversResponse, vehiclesResponse] = await Promise.all([
                fetch(`${this.app.apiBase}/users/drivers`, {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                }),
                fetch(`${this.app.apiBase}/vehicles/available`, {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                })
            ]);

            if (!driversResponse.ok || !vehiclesResponse.ok) {
                throw new Error('Ошибка загрузки данных');
            }

            const drivers = await driversResponse.json();
            const availableVehicles = await vehiclesResponse.json();

            const modal = document.createElement('div');
            modal.className = 'modal active';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Назначение водителя и автомобиля</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="assignment-form">
                            <div class="form-group">
                                <label>Водитель</label>
                                <select id="assignment-driver" name="driverId" required>
                                    <option value="">Выберите водителя</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Автомобиль</label>
                                <select id="assignment-vehicle" name="vehicleId" required>
                                    <option value="">Выберите автомобиль</option>
                                    ${availableVehicles.length === 0 ?
                    '<option value="" disabled>Нет доступных автомобилей</option>' : ''}
                                </select>
                                ${availableVehicles.length === 0 ?
                    '<p style="color: #ef4444; margin-top: 8px;">❌ Нет доступных автомобилей. Добавьте новый автомобиль или освободите занятый.</p>' : ''}
                            </div>
                            <div class="modal-actions" style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 20px;">
                                <button type="button" class="btn btn-outline" id="cancel-assign">Отмена</button>
                                <button type="submit" class="btn btn-primary" ${availableVehicles.length === 0 ? 'disabled' : ''}>
                                    Назначить
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            const driverSelect = modal.querySelector('#assignment-driver');
            const vehicleSelect = modal.querySelector('#assignment-vehicle');

            // Заполняем водителей
            drivers.forEach(driver => {
                const option = document.createElement('option');
                option.value = driver.id;
                option.textContent = `${driver.first_name} ${driver.last_name} (${driver.email})`;
                driverSelect.appendChild(option);
            });

            // Заполняем автомобили
            availableVehicles.forEach(vehicle => {
                const option = document.createElement('option');
                option.value = vehicle.id;
                option.textContent = `${vehicle.model} (${vehicle.license_plate}) - ${vehicle.capacity} мест`;
                vehicleSelect.appendChild(option);
            });

            const closeModal = () => modal.remove();

            modal.querySelector('.close-modal').addEventListener('click', closeModal);
            modal.querySelector('#cancel-assign').addEventListener('click', closeModal);

            modal.querySelector('#assignment-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.assignDriver(bookingId, modal);
            });

        } catch (error) {
            console.error('❌ Ошибка при открытии модального окна назначения:', error);
            this.app.uiManager.showNotification('Ошибка загрузки данных', 'error');
        }
    }

    async assignDriver(bookingId, modal) {
        try {
            const formData = new FormData(modal.querySelector('#assignment-form'));
            const driverId = parseInt(formData.get('driverId'));
            const vehicleId = parseInt(formData.get('vehicleId'));

            console.log('🚗 Назначение водителя:', { bookingId, driverId, vehicleId });

            const response = await fetch(`${this.app.apiBase}/bookings/${bookingId}/assign`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    driverId: driverId,
                    vehicleId: vehicleId
                })
            });

            console.log('📞 Статус ответа назначения:', response.status);

            if (response.ok) {
                const result = await response.json();
                console.log('✅ Водитель назначен:', result);
                this.app.uiManager.showNotification('Водитель и автомобиль назначены', 'success');
                modal.remove();
                await this.loadAllBookings();
                await this.app.vehicleManager.loadVehicles();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка назначения водителя:', error);
                this.app.uiManager.showNotification('Ошибка назначения: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при назначении:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    showBookingModal(route) {
        this.currentBookingRoute = route;
        const modal = document.getElementById('booking-modal');
        const routeInfo = document.getElementById('route-info');

        routeInfo.innerHTML = `
            <div class="route-info-card">
                <h4>${route.name}</h4>
                <p>${route.startPoint} → ${route.endPoint}</p>
                <p><strong>Цена за место:</strong> ${route.basePrice} ₽</p>
            </div>
        `;

        document.getElementById('price-per-seat').textContent = `${route.basePrice} ₽`;
        this.updateTotalPrice();

        modal.classList.add('active');
    }

    updateTotalPrice() {
        const seats = parseInt(document.getElementById('booking-seats').value) || 1;
        const price = this.currentBookingRoute.basePrice;
        const total = seats * price;
        document.getElementById('total-price').textContent = `${total} ₽`;
    }

    async handleBooking(e) {
        e.preventDefault();
        if (this.app.currentUser.role !== 'passenger') return;

        const formData = new FormData(e.target);
        const data = {
            route_id: this.currentBookingRoute.id,
            booking_date: formData.get('bookingDate'),
            departure_time: formData.get('departureTime'),
            seats: parseInt(formData.get('seats'))
        };

        try {
            const response = await fetch(`${this.app.apiBase}/bookings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.app.uiManager.showNotification('Поездка забронирована!', 'success');
                this.app.uiManager.hideModal();
                e.target.reset();
                this.loadMyBookings();
            } else {
                this.app.uiManager.showNotification(result.message || 'Ошибка бронирования', 'error');
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }
}
class RouteManager {
    constructor(app) {
        this.app = app;
    }

    async loadRoutes() {
        try {
            const response = await fetch(`${this.app.apiBase}/routes`);
            if (response.ok) {
                this.app.routes = await response.json();
                this.displayRoutes(this.app.routes);
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка загрузки маршрутов', 'error');
        }
    }

    async loadRoutesManagement() {
        try {
            console.log('🔄 Загрузка маршрутов для управления...');
            const response = await fetch(`${this.app.apiBase}/routes`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.allRoutes = await response.json();
                console.log(`✅ Загружено маршрутов: ${this.app.allRoutes.length}`);
                this.displayRoutesManagement();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка загрузки маршрутов:', error);
                this.app.uiManager.showNotification('Ошибка загрузки маршрутов', 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка загрузки маршрутов:', error);
            this.app.uiManager.showNotification('Ошибка загрузки маршрутов', 'error');
        }
    }

    displayRoutes(routes) {
        const container = document.getElementById('routes-list');
        container.innerHTML = '';

        routes.forEach(route => {
            const routeElement = this.createRouteCard(route);
            container.appendChild(routeElement);
        });
    }

    displayRoutesManagement() {
        const container = document.getElementById('routes-management-list');
        if (!container) {
            console.error('❌ Контейнер routes-management-list не найден!');
            return;
        }

        console.log('🔄 Отображение маршрутов управления, количество:', this.app.allRoutes?.length);

        container.innerHTML = '';

        if (!this.app.allRoutes || this.app.allRoutes.length === 0) {
            container.innerHTML = '<div class="empty-state">🚐 Маршруты не найдены</div>';
            console.log('ℹ️ Нет маршрутов для отображения');
            return;
        }

        this.app.allRoutes.forEach((route, index) => {
            console.log(`🔄 Создание карточки маршрута ${index + 1}:`, route);
            const routeElement = this.createManagementRouteCard(route);
            container.appendChild(routeElement);
        });

        console.log('✅ Маршруты управления отображены');
    }

    createRouteCard(route) {
        const div = document.createElement('div');
        div.className = 'route-card';
        div.innerHTML = `
            <div class="route-header">
                <div>
                    <h3 class="route-title">${route.name || 'Маршрут'}</h3>
                    <div class="route-details">
                        <div class="route-points">
                            <div class="route-point">${route.startPoint || route.start_point || 'Отправление'}</div>
                            <div class="route-arrow">→</div>
                            <div class="route-point">${route.endPoint || route.end_point || 'Назначение'}</div>
                        </div>
                        <div class="route-info">
                            <div class="info-item">🕒 ${Math.floor((route.duration || 0) / 60)}ч ${(route.duration || 0) % 60}мин</div>
                            <div class="info-item">📏 ${route.distance || 0} км</div>
                        </div>
                    </div>
                </div>
                <div class="route-price">${route.basePrice || route.base_price || 0} ₽</div>
            </div>
            ${this.app.currentUser?.role === 'passenger' ?
                `<button class="btn btn-primary btn-book" data-route-id="${route.id}">Забронировать</button>` :
                ''
            }
        `;

        if (this.app.currentUser?.role === 'passenger') {
            div.querySelector('.btn-book').addEventListener('click', () => {
                this.app.bookingManager.showBookingModal(route);
            });
        }

        return div;
    }

    createManagementRouteCard(route) {
        const div = document.createElement('div');
        div.className = 'route-card';

        div.innerHTML = `
            <div class="route-header">
                <div>
                    <h3 class="route-title">${route.name || 'Маршрут'}</h3>
                    <div class="route-details">
                        <div class="route-points">
                            <div class="route-point">${route.startPoint || route.start_point || 'Отправление'}</div>
                            <div class="route-arrow">→</div>
                            <div class="route-point">${route.endPoint || route.end_point || 'Назначение'}</div>
                        </div>
                        <div class="route-info">
                            <div class="info-item">🕒 ${Math.floor((route.duration || 0) / 60)}ч ${(route.duration || 0) % 60}мин</div>
                            <div class="info-item">📏 ${route.distance || 0} км</div>
                        </div>
                    </div>
                </div>
                <div class="route-price">${route.basePrice || route.base_price || 0} ₽</div>
            </div>
            <div class="route-actions">
                <button class="btn btn-outline btn-edit-route" data-route-id="${route.id}">
                    Редактировать
                </button>
                <button class="btn btn-danger btn-delete-route" data-route-id="${route.id}">
                    Удалить
                </button>
            </div>
        `;

        // Обработчики для кнопок
        div.querySelector('.btn-edit-route').addEventListener('click', () => {
            this.showRouteModal(route);
        });

        div.querySelector('.btn-delete-route').addEventListener('click', () => {
            this.deleteRoute(route.id);
        });

        return div;
    }

    filterRoutes(searchTerm) {
        if (!searchTerm.trim()) {
            this.displayRoutes(this.app.routes);
            return;
        }

        const filtered = this.app.routes.filter(route =>
            (route.startPoint && route.startPoint.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.start_point && route.start_point.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.endPoint && route.endPoint.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.end_point && route.end_point.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.name && route.name.toLowerCase().includes(searchTerm.toLowerCase()))
        );

        this.displayRoutes(filtered);

        // Показываем уведомление о количестве найденных маршрутов
        if (searchTerm.trim()) {
            const foundCount = filtered.length;
            const totalCount = this.app.routes.length;
            this.app.uiManager.showNotification(`Найдено маршрутов: ${foundCount} из ${totalCount}`, 'info');
        }
    }

    filterManagementRoutes(searchTerm) {
        if (!this.app.allRoutes) return;

        const container = document.getElementById('routes-management-list');
        if (!container) return;

        if (!searchTerm.trim()) {
            // Если поиск пустой, показываем все маршруты
            this.displayRoutesManagement();
            return;
        }

        const filtered = this.app.allRoutes.filter(route =>
            (route.name && route.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.start_point && route.start_point.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.startPoint && route.startPoint.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.end_point && route.end_point.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (route.endPoint && route.endPoint.toLowerCase().includes(searchTerm.toLowerCase()))
        );

        // Очищаем контейнер и отображаем отфильтрованные маршруты
        container.innerHTML = '';

        if (filtered.length === 0) {
            container.innerHTML = '<div class="empty-state">🚐 Маршруты не найдены</div>';
            return;
        }

        filtered.forEach(route => {
            const routeElement = this.createManagementRouteCard(route);
            container.appendChild(routeElement);
        });

        // Показываем уведомление о количестве найденных маршрутов
        const foundCount = filtered.length;
        const totalCount = this.app.allRoutes.length;
        this.app.uiManager.showNotification(`Найдено маршрутов: ${foundCount} из ${totalCount}`, 'info');
    }

    showFilters() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>🔍 Фильтрация маршрутов</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="filters-form">
                        <div class="form-group">
                            <label>Пункт отправления</label>
                            <input type="text" id="filter-start-point" placeholder="Например: Минск">
                        </div>
                        
                        <div class="form-group">
                            <label>Пункт назначения</label>
                            <input type="text" id="filter-end-point" placeholder="Например: Брест">
                        </div>
                        
                        <div class="form-group">
                            <label>Максимальная цена</label>
                            <input type="number" id="filter-max-price" placeholder="Например: 50" min="0">
                        </div>
                        
                        <div class="form-group">
                            <label>Максимальное время в пути (часы)</label>
                            <input type="number" id="filter-max-duration" placeholder="Например: 3" min="0" step="0.5">
                        </div>
                        
                        <div class="form-group">
                            <label>Сортировка</label>
                            <select id="filter-sort">
                                <option value="name">По названию (А-Я)</option>
                                <option value="name_desc">По названию (Я-А)</option>
                                <option value="price">По цене (сначала дешевые)</option>
                                <option value="price_desc">По цене (сначала дорогие)</option>
                                <option value="duration">По времени (сначала короткие)</option>
                                <option value="duration_desc">По времени (сначала длинные)</option>
                            </select>
                        </div>
                        
                        <div class="modal-actions" style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 20px;">
                            <button type="button" class="btn btn-outline" id="reset-filters">Сбросить</button>
                            <button type="submit" class="btn btn-primary">Применить фильтры</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const closeModal = () => modal.remove();

        modal.querySelector('.close-modal').addEventListener('click', closeModal);

        modal.querySelector('#reset-filters').addEventListener('click', () => {
            this.resetFilters();
            closeModal();
        });

        modal.querySelector('#filters-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.applyFilters();
            closeModal();
        });
    }

    applyFilters() {
        const startPoint = document.getElementById('filter-start-point')?.value.toLowerCase() || '';
        const endPoint = document.getElementById('filter-end-point')?.value.toLowerCase() || '';
        const maxPrice = parseFloat(document.getElementById('filter-max-price')?.value) || Infinity;
        const maxDuration = parseFloat(document.getElementById('filter-max-duration')?.value) || Infinity;
        const sortBy = document.getElementById('filter-sort')?.value || 'name';

        let filteredRoutes = this.app.routes.filter(route => {
            const matchesStart = !startPoint ||
                (route.startPoint && route.startPoint.toLowerCase().includes(startPoint)) ||
                (route.start_point && route.start_point.toLowerCase().includes(startPoint));

            const matchesEnd = !endPoint ||
                (route.endPoint && route.endPoint.toLowerCase().includes(endPoint)) ||
                (route.end_point && route.end_point.toLowerCase().includes(endPoint));

            const routePrice = route.basePrice || route.base_price || 0;
            const matchesPrice = routePrice <= maxPrice;

            const routeDuration = route.duration || 0;
            const routeDurationHours = routeDuration / 60;
            const matchesDuration = routeDurationHours <= maxDuration;

            return matchesStart && matchesEnd && matchesPrice && matchesDuration;
        });

        // Сортировка
        filteredRoutes.sort((a, b) => {
            switch (sortBy) {
                case 'name_desc':
                    return (b.name || '').localeCompare(a.name || '');
                case 'price':
                    return (a.basePrice || a.base_price || 0) - (b.basePrice || b.base_price || 0);
                case 'price_desc':
                    return (b.basePrice || b.base_price || 0) - (a.basePrice || a.base_price || 0);
                case 'duration':
                    return (a.duration || 0) - (b.duration || 0);
                case 'duration_desc':
                    return (b.duration || 0) - (a.duration || 0);
                default:
                    return (a.name || '').localeCompare(b.name || '');
            }
        });

        this.displayRoutes(filteredRoutes);
        this.app.uiManager.showNotification(`Найдено маршрутов: ${filteredRoutes.length} из ${this.app.routes.length}`, 'info');
    }

    resetFilters() {
        const filterForm = document.getElementById('filters-form');
        if (filterForm) {
            filterForm.reset();
        }

        this.displayRoutes(this.app.routes);
        this.app.uiManager.showNotification('Фильтры сброшены', 'info');
    }

    showRouteModal(route = null) {
        const isEdit = !!route;
        const modal = document.getElementById('route-modal');
        const title = document.getElementById('route-modal-title');
        const submitBtn = document.getElementById('route-submit-btn');
        const form = document.getElementById('route-form');

        title.textContent = isEdit ? 'Редактировать маршрут' : 'Добавить маршрут';
        submitBtn.textContent = isEdit ? 'Сохранить изменения' : 'Добавить маршрут';

        // Заполняем форму данными если редактируем
        if (isEdit) {
            document.getElementById('route-id').value = route.id;
            document.getElementById('route-name').value = route.name || '';
            document.getElementById('route-start-point').value = route.startPoint || route.start_point || '';
            document.getElementById('route-end-point').value = route.endPoint || route.end_point || '';
            document.getElementById('route-distance').value = route.distance || '';
            document.getElementById('route-duration').value = route.duration || '';
            document.getElementById('route-base-price').value = route.basePrice || route.base_price || '';
        } else {
            form.reset();
        }

        modal.classList.add('active');

        // Обработчики
        modal.querySelector('.close-modal').addEventListener('click', () => {
            modal.classList.remove('active');
        });

        form.onsubmit = (e) => this.handleRouteSubmit(e, isEdit);
    }

    async handleRouteSubmit(e, isEdit) {
        e.preventDefault();
        const formData = new FormData(e.target);

        const routeData = {
            name: formData.get('name'),
            start_point: formData.get('start_point'),
            end_point: formData.get('end_point'),
            distance: parseFloat(formData.get('distance')),
            duration: parseInt(formData.get('duration')),
            base_price: parseFloat(formData.get('base_price'))
        };

        try {
            const url = isEdit ?
                `${this.app.apiBase}/routes/${formData.get('id')}` :
                `${this.app.apiBase}/routes`;

            const method = isEdit ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(routeData)
            });

            if (response.ok) {
                const result = await response.json();
                this.app.uiManager.showNotification(
                    isEdit ? 'Маршрут обновлен!' : 'Маршрут добавлен!',
                    'success'
                );
                document.getElementById('route-modal').classList.remove('active');
                await this.refreshAllRoutes();
            } else {
                const error = await response.json();
                this.app.uiManager.showNotification(error.error || 'Ошибка сохранения', 'error');
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async refreshAllRoutes() {
        console.log('🔄 Обновление всех списков маршрутов...');

        try {
            const response = await fetch(`${this.app.apiBase}/routes`);
            if (response.ok) {
                const freshRoutes = await response.json();

                this.app.routes = freshRoutes;
                this.app.allRoutes = freshRoutes;

                console.log('✅ Данные обновлены, перерисовываем все секции...');
                this.displayRoutes(this.app.routes);
                this.displayRoutesManagement();

                console.log('✅ Все списки маршрутов обновлены и перерисованы');
            }
        } catch (error) {
            console.error('❌ Ошибка обновления маршрутов:', error);
        }
    }

    async deleteRoute(routeId) {
        const confirmed = await this.app.uiManager.showConfirmationModal(
            'Подтверждение удаления',
            'Вы уверены, что хотите удалить этот маршрут?<br><strong>Это действие нельзя отменить.</strong>',
            'Удалить маршрут',
            'Отмена'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${this.app.apiBase}/routes/${routeId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.uiManager.showNotification('Маршрут удален!', 'success');
                await this.refreshAllRoutes();
            } else {
                const error = await response.json();
                this.app.uiManager.showNotification('Ошибка удаления: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при удалении:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }
}
class VehicleManager {
    constructor(app) {
        this.app = app;
    }

    async loadVehicles() {
        try {
            console.log('🔄 Загрузка автомобилей...');

            const response = await fetch(`${this.app.apiBase}/vehicles`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.vehicles = await response.json();
                console.log(`✅ Загружено автомобилей: ${this.app.vehicles.length}`);
                this.displayVehicles();
            } else {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
        } catch (error) {
            console.error('❌ Ошибка загрузки автомобилей:', error);
            this.app.uiManager.showNotification('Ошибка загрузки данных об автомобилях', 'error');
        }
    }

    displayVehicles() {
        const container = document.getElementById('vehicles-list');
        if (!container) {
            console.log('❌ Контейнер vehicles-list не найден');
            return;
        }

        container.innerHTML = '';

        if (!this.app.vehicles || this.app.vehicles.length === 0) {
            container.innerHTML = '<div class="empty-state">🚗 Автомобили не найдены</div>';
            return;
        }

        this.app.vehicles.forEach(vehicle => {
            const vehicleElement = this.createVehicleCard(vehicle);
            container.appendChild(vehicleElement);
        });
    }

    createVehicleCard(vehicle) {
        const div = document.createElement('div');
        div.className = 'vehicle-card';

        const isActive = vehicle.isActive !== undefined ? vehicle.isActive :
            vehicle.is_active !== undefined ? vehicle.is_active : true;

        div.innerHTML = `
            <div class="vehicle-header">
                <h4>${vehicle.model || 'Модель не указана'}</h4>
                <span class="vehicle-status ${isActive ? 'active' : 'inactive'}">
                    ${isActive ? ' В рейсе' : ' Свободен'}
                </span>
            </div>
            <div class="vehicle-details">
                <p><strong>Гос. номер:</strong> ${vehicle.license_plate || 'Не указан'}</p>
                <p><strong>Вместимость:</strong> ${vehicle.capacity || 0} мест</p>
                <p><strong>Цвет:</strong> ${vehicle.color || 'Не указан'}</p>
                <p><strong>Год:</strong> ${vehicle.year || 'Не указан'}</p>
                ${vehicle.driver ? `
                    <p><strong>Водитель:</strong> ${vehicle.driver.first_name || ''} ${vehicle.driver.last_name || ''}</p>
                ` : '<p><strong>Водитель:</strong> Не назначен</p>'}
            </div>
            ${this.app.currentUser?.role === 'admin' ? `
                <div class="vehicle-actions">
                    <button class="btn btn-outline btn-edit-vehicle" data-vehicle-id="${vehicle.id}">Редактировать</button>
                    <button class="btn btn-danger btn-delete-vehicle" data-vehicle-id="${vehicle.id}">Удалить</button>
                </div>
            ` : ''}
        `;

        if (this.app.currentUser?.role === 'admin') {
            div.querySelector('.btn-edit-vehicle').addEventListener('click', () => {
                this.showVehicleModal(vehicle);
            });

            div.querySelector('.btn-delete-vehicle').addEventListener('click', () => {
                this.deleteVehicle(vehicle.id);
            });
        }

        return div;
    }

    showVehicleModal(vehicle = null) {
        const isEdit = !!vehicle;
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>${isEdit ? 'Редактирование' : 'Добавление'} автомобиля</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="${isEdit ? 'edit-vehicle-form' : 'add-vehicle-form'}">
                        <div class="form-group">
                            <label>Модель</label>
                            <input type="text" name="model" value="${vehicle?.model || ''}" required>
                        </div>
                        <div class="form-group">
                            <label>Гос. номер</label>
                            <input type="text" name="license_plate" value="${vehicle?.license_plate || vehicle?.licensePlate || ''}" required>
                        </div>
                        <div class="form-group">
                            <label>Вместимость</label>
                            <input type="number" name="capacity" value="${vehicle?.capacity || ''}" required>
                        </div>
                        <div class="form-group">
                            <label>Цвет</label>
                            <input type="text" name="color" value="${vehicle?.color || ''}">
                        </div>
                        <div class="form-group">
                            <label>Год выпуска</label>
                            <input type="number" name="year" value="${vehicle?.year || ''}">
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">
                            ${isEdit ? 'Обновить' : 'Добавить'}
                        </button>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.close-modal').addEventListener('click', () => modal.remove());

        const form = modal.querySelector('form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveVehicle(vehicle?.id, form, modal);
        });
    }

    async saveVehicle(vehicleId, form, modal) {
        const formData = new FormData(form);

        const data = {
            model: formData.get('model'),
            license_plate: formData.get('license_plate'),
            capacity: parseInt(formData.get('capacity')),
            color: formData.get('color'),
            year: formData.get('year') ? parseInt(formData.get('year')) : null
        };

        console.log('🚗 Данные для сохранения автомобиля:', data);

        // Валидация обязательных полей
        if (!data.license_plate || !data.model || !data.capacity) {
            this.app.uiManager.showNotification('Заполните обязательные поля: гос. номер, модель, вместимость', 'error');
            return;
        }

        try {
            const url = vehicleId ? `${this.app.apiBase}/vehicles/${vehicleId}` : `${this.app.apiBase}/vehicles`;
            const method = vehicleId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(data)
            });

            console.log('📞 Статус ответа:', response.status);

            if (response.ok) {
                const result = await response.json();
                console.log('✅ Автомобиль сохранен:', result);
                this.app.uiManager.showNotification(`Автомобиль ${vehicleId ? 'обновлен' : 'добавлен'}`, 'success');
                modal.remove();
                this.loadVehicles();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка сохранения:', error);
                this.app.uiManager.showNotification('Ошибка сохранения: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети:', error);
            this.app.uiManager.showNotification('Ошибка сети: ' + error.message, 'error');
        }
    }

    async deleteVehicle(vehicleId) {
        const confirmed = await this.app.uiManager.showConfirmationModal(
            'Подтверждение удаления',
            'Вы уверены, что хотите удалить этот автомобиль?<br><strong>Это действие нельзя отменить.</strong>',
            'Удалить автомобиль',
            'Отмена'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${this.app.apiBase}/vehicles/${vehicleId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.uiManager.showNotification('Автомобиль удален', 'success');
                this.loadVehicles();
            } else {
                const error = await response.json();
                this.app.uiManager.showNotification('Ошибка удаления: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при удалении:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async handleAddVehicle(e) {
        e.preventDefault();

        console.log('🔄 Начало обработки добавления автомобиля...');

        if (this.app.currentUser?.role !== 'admin') {
            this.app.uiManager.showNotification('Недостаточно прав', 'error');
            return;
        }

        const formData = new FormData(e.target);

        const vehicleData = {
            license_plate: formData.get('license_plate'),
            model: formData.get('model'),
            capacity: parseInt(formData.get('capacity')),
            color: formData.get('color'),
            year: formData.get('year') ? parseInt(formData.get('year')) : null
        };

        console.log('🚗 Подготовленные данные (snake_case):', vehicleData);

        // Валидация обязательных полей
        if (!vehicleData.license_plate || !vehicleData.model || !vehicleData.capacity) {
            console.log('❌ Ошибка валидации: не все обязательные поля заполнены');
            this.app.uiManager.showNotification('Заполните обязательные поля: гос. номер, модель, вместимость', 'error');
            return;
        }

        try {
            console.log('📞 Отправка запроса на сервер...');

            const response = await fetch(`${this.app.apiBase}/vehicles`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(vehicleData)
            });

            console.log('📞 Статус ответа:', response.status);

            const result = await response.json();
            console.log('📞 Полный ответ сервера:', result);

            if (response.ok) {
                this.app.uiManager.showNotification('Автомобиль успешно добавлен!', 'success');
                document.getElementById('add-vehicle-modal').classList.remove('active');
                e.target.reset();
                this.loadVehicles();
            } else {
                const errorMessage = result.message || result.error || 'Неизвестная ошибка';
                console.error('❌ Ошибка сервера:', errorMessage);
                this.app.uiManager.showNotification(`Ошибка: ${errorMessage}`, 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети:', error);
            this.app.uiManager.showNotification('Ошибка соединения с сервером', 'error');
        }
    }
}
class UserManager {
    constructor(app) {
        this.app = app;
    }

    async loadUsers() {
        try {
            console.log('🔄 Загрузка пользователей...');
            const response = await fetch(`${this.app.apiBase}/users`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            console.log('📞 Статус ответа пользователей:', response.status);

            if (response.ok) {
                this.app.users = await response.json();
                console.log(`✅ Загружено пользователей: ${this.app.users.length}`);

                // Применяем текущий фильтр если он есть
                const currentFilter = document.getElementById('user-role-filter')?.value || '';
                this.filterUsersByRole(currentFilter);

            } else {
                const error = await response.json();
                console.error('❌ Ошибка загрузки пользователей:', error);
                this.app.uiManager.showNotification('Ошибка загрузки пользователей', 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при загрузке пользователей:', error);
            this.app.uiManager.showNotification('Ошибка загрузки пользователей', 'error');
        }
    }

    displayUsers() {
        console.log('🔄 displayUsers вызван, users:', this.app.users);

        let container = document.getElementById('users-list');

        if (!container) {
            console.error('❌ Контейнер users-list не найден!');
            return;
        }

        // Вместо прямой отрисовки используем фильтр
        const currentFilter = document.getElementById('user-role-filter')?.value || '';
        this.filterUsersByRole(currentFilter);

        console.log('✅ Пользователи отображены');
    }

    filterUsersByRole(role) {
        if (!this.app.users) return;

        const container = document.getElementById('users-list');
        if (!container) return;

        let filteredUsers;

        if (!role) {
            // Если фильтр не выбран, показываем всех пользователей
            filteredUsers = this.app.users;
        } else {
            // Фильтруем пользователей по выбранной роли
            filteredUsers = this.app.users.filter(user => user.role === role);
        }

        // Очищаем контейнер и отображаем отфильтрованных пользователей
        container.innerHTML = '';

        if (filteredUsers.length === 0) {
            if (role) {
                container.innerHTML = `<div class="empty-state">👤 Пользователи с ролью "${this.app.getRoleText(role)}" не найдены</div>`;
            } else {
                container.innerHTML = '<div class="empty-state">👤 Пользователи не найдены</div>';
            }
            return;
        }

        // Сортируем пользователей: сначала активные, потом заблокированные
        filteredUsers.sort((a, b) => {
            const aActive = a.is_active !== false;
            const bActive = b.is_active !== false;

            if (aActive && !bActive) return -1;
            if (!aActive && bActive) return 1;
            return 0;
        });

        filteredUsers.forEach(user => {
            const userElement = this.createUserCard(user);
            container.appendChild(userElement);
        });

        // Показываем уведомление о количестве найденных пользователей
        const foundCount = filteredUsers.length;
        const totalCount = this.app.users.length;
        const roleText = role ? ` с ролью "${this.app.getRoleText(role)}"` : '';
        this.app.uiManager.showNotification(`Найдено пользователей${roleText}: ${foundCount} из ${totalCount}`, 'info');
    }

    createUserCard(user) {
        const div = document.createElement('div');
        div.className = 'user-card';

        const roleTexts = {
            'passenger': 'Пассажир',
            'dispatcher': 'Диспетчер',
            'admin': 'Администратор',
            'driver': 'Водитель'
        };

        // Используем правильные названия полей из API
        const firstName = user.first_name || '';
        const lastName = user.last_name || '';
        const email = user.email || 'Email не указан';
        const phone = user.phone || 'Телефон не указан';
        const role = user.role || 'passenger';
        const isActive = user.is_active !== undefined ? user.is_active : true;

        div.innerHTML = `
            <div class="user-info">
                <h4>${firstName} ${lastName}</h4>
                <div class="user-meta">
                    <p>${email}</p>
                    <p>${phone}</p>
                </div>
            </div>
            <div class="user-right">
                <span class="user-role-badge ${role}">${roleTexts[role] || role}</span>
                <div class="user-actions">
                    <button class="btn btn-outline btn-edit-role" data-user-id="${user.id}">Изменить роль</button>
                    ${isActive ? `
                        <button class="btn btn-danger btn-block" data-user-id="${user.id}">Заблокировать</button>
                    ` : `
                        <button class="btn btn-outline btn-activate" data-user-id="${user.id}">Активировать</button>
                    `}
                </div>
            </div>
        `;

        // Обработчики действий
        div.querySelector('.btn-edit-role').addEventListener('click', () => {
            this.showRoleModal(user);
        });

        if (isActive) {
            div.querySelector('.btn-block').addEventListener('click', () => {
                this.blockUser(user.id);
            });
        } else {
            div.querySelector('.btn-activate').addEventListener('click', () => {
                this.activateUser(user.id);
            });
        }

        return div;
    }

    showRoleModal(user) {
        console.log('👤 Открытие модального окна изменения роли для:', user);

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Изменение роли пользователя</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Пользователь: <strong>${user.first_name || ''} ${user.last_name || ''}</strong></p>
                    <p>Email: <strong>${user.email || ''}</strong></p>
                    <form id="role-form">
                        <div class="form-group">
                            <label>Роль</label>
                            <select id="user-role" name="role" required>
                                <option value="passenger" ${user.role === 'passenger' ? 'selected' : ''}>Пассажир</option>
                                <option value="dispatcher" ${user.role === 'dispatcher' ? 'selected' : ''}>Диспетчер</option>
                                <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Администратор</option>
                            </select>
                        </div>
                        <div class="modal-actions" style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 20px;">
                            <button type="button" class="btn btn-outline" id="cancel-role">Отмена</button>
                            <button type="submit" class="btn btn-primary">Сохранить</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Обработчики
        const closeModal = () => modal.remove();

        modal.querySelector('.close-modal').addEventListener('click', closeModal);
        modal.querySelector('#cancel-role').addEventListener('click', closeModal);

        modal.querySelector('#role-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.updateUserRole(user.id, modal);
        });
    }

    async updateUserRole(userId, modal) {
        try {
            const formData = new FormData(modal.querySelector('#role-form'));
            const role = formData.get('role');

            console.log('🔄 Изменение роли пользователя:', userId, 'на роль:', role);

            const response = await fetch(`${this.app.apiBase}/users/${userId}/role`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ role })
            });

            console.log('📞 Статус ответа:', response.status);

            if (response.ok) {
                this.app.uiManager.showNotification('Роль пользователя обновлена', 'success');
                modal.remove();
                this.loadUsers();
            } else {
                const error = await response.json();
                console.error('❌ Ошибка обновления роли:', error);
                this.app.uiManager.showNotification('Ошибка обновления роли: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при изменении роли:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async blockUser(userId) {
        const user = this.app.users.find(u => u.id === userId);
        if (!user) return;

        const confirmed = await this.app.uiManager.showConfirmationModal(
            'Подтверждение блокировки',
            `Вы уверены, что хотите заблокировать пользователя?<br><strong>${user.first_name} ${user.last_name} (${user.email})</strong><br>Пользователь не сможет войти в систему до активации.`,
            'Заблокировать',
            'Отмена'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${this.app.apiBase}/users/${userId}/block`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.uiManager.showNotification('Пользователь заблокирован', 'success');
                this.loadUsers();
            } else {
                const error = await response.json();
                this.app.uiManager.showNotification('Ошибка блокировки: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при блокировке:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    async activateUser(userId) {
        try {
            const response = await fetch(`${this.app.apiBase}/users/${userId}/activate`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (response.ok) {
                this.app.uiManager.showNotification('Пользователь активирован', 'success');
                this.loadUsers();
            } else {
                this.app.uiManager.showNotification('Ошибка активации пользователя', 'error');
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }

    showAddUserModal() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Добавление сотрудника</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="add-user-form">
                        <div class="form-row">
                            <div class="form-group">
                                <label>Имя</label>
                                <input type="text" name="firstName" required>
                            </div>
                            <div class="form-group">
                                <label>Фамилия</label>
                                <input type="text" name="lastName" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Email</label>
                            <input type="email" name="email" required>
                        </div>
                        <div class="form-group">
                            <label>Телефон</label>
                            <input type="tel" name="phone">
                        </div>
                        <div class="form-group">
                            <label>Пароль</label>
                            <input type="password" name="password" required>
                        </div>
                        <div class="form-group">
                            <label>Роль</label>
                            <select name="role" required>
                                <option value="dispatcher">Диспетчер</option>
                                <option value="admin">Администратор</option>
                            </select>
                        </div>
                        <button type="submit" class="btn btn-primary btn-full">Добавить сотрудника</button>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.close-modal').addEventListener('click', () => modal.remove());
        modal.querySelector('#add-user-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.addUser(modal);
        });
    }

    async addUser(modal) {
        const formData = new FormData(modal.querySelector('#add-user-form'));
        const data = {
            email: formData.get('email'),
            password: formData.get('password'),
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            phone: formData.get('phone'),
            role: formData.get('role')
        };

        try {
            const response = await fetch(`${this.app.apiBase}/users/staff`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                this.app.uiManager.showNotification('Сотрудник добавлен', 'success');
                modal.remove();
                this.loadUsers();
            } else {
                this.app.uiManager.showNotification('Ошибка добавления сотрудника', 'error');
            }
        } catch (error) {
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }
}
class UIManager {
    constructor(app) {
        this.app = app;
    }

    showPage(pageId) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        document.getElementById(pageId).classList.add('active');
    }

    showSection(sectionId) {
        console.log('🎯 Переход к секции:', sectionId);

        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        let sectionElement = document.getElementById(`${sectionId}-section`);

        // Если секции нет, создаем ее
        if (!sectionElement) {
            console.log(`🔄 Секция ${sectionId}-section не найдена, создаем...`);
            sectionElement = document.createElement('div');
            sectionElement.id = `${sectionId}-section`;
            sectionElement.className = 'content-section';

            const mainContainer = document.querySelector('.dashboard-content') || document.querySelector('.main-content') || document.body;
            mainContainer.appendChild(sectionElement);
        }

        const navLink = document.querySelector(`[data-page="${sectionId}"]`);

        if (sectionElement) sectionElement.classList.add('active');
        if (navLink) navLink.classList.add('active');

        // Загружаем данные для активного раздела
        switch (sectionId) {
            case 'my-bookings':
                this.app.bookingManager.loadMyBookings();
                break;
            case 'bookings-management':
                this.app.bookingManager.loadAllBookings();
                break;
            case 'vehicles':
                this.app.vehicleManager.loadVehicles();
                break;
            case 'users':
                this.app.userManager.loadUsers();
                break;
            case 'reports':
                this.app.loadReports();
                break;
            case 'routes-management':
                this.app.routeManager.loadRoutesManagement();
                break;
        }
    }

    showAuth() {
        this.showPage('login-page');
    }

    showDashboard() {
        this.showPage('dashboard-page');
        this.updateUserInfo();
        this.app.loadInitialData();
    }

    updateUserInfo() {
        document.getElementById('user-name').textContent =
            `${this.app.currentUser.first_name} ${this.app.currentUser.last_name}`;
        document.getElementById('user-role').textContent = this.app.getRoleText(this.app.currentUser.role);

        // Устанавливаем класс для ролевого CSS
        document.body.className = `user-${this.app.currentUser.role}`;
    }

    showNotification(message, type = 'info') {
        // Создаем уведомление
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            border-radius: 8px;
            z-index: 10000;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    hideModal() {
        document.getElementById('booking-modal').classList.remove('active');
        this.app.bookingManager.currentBookingRoute = null;
    }

    async showConfirmationModal(title, message, confirmText = 'Подтвердить', cancelText = 'Отмена') {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.className = 'modal active';
            modal.innerHTML = `
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>${title}</h3>
                        <button class="close-modal">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div class="confirmation-message">
                            <p>${message}</p>
                        </div>
                        <div class="modal-actions">
                            <button class="btn btn-outline" id="cancel-action">${cancelText}</button>
                            <button class="btn btn-danger" id="confirm-action">${confirmText}</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            const closeModal = () => {
                modal.remove();
                resolve(false);
            };

            modal.querySelector('.close-modal').addEventListener('click', closeModal);
            modal.querySelector('#cancel-action').addEventListener('click', closeModal);

            modal.querySelector('#confirm-action').addEventListener('click', () => {
                modal.remove();
                resolve(true);
            });
        });
    }
}
class ReviewManager {
    constructor(app) {
        this.app = app;
    }

    showReviewModal(bookingId) {
        const booking = this.app.bookings.find(b => b.id === bookingId);
        if (!booking) return;

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Оставить отзыв о поездке</h3>
                    <button class="close-modal">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="booking-info" style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
                        <h4 style="margin: 0 0 8px 0;">${booking.route?.name || 'Маршрут'}</h4>
                        <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">
                            ${booking.route?.start_point} → ${booking.route?.end_point}
                        </p>
                        <p style="margin: 4px 0 0 0; color: var(--text-secondary); font-size: 0.9rem;">
                            ${new Date(booking.booking_date || booking.bookingDate).toLocaleDateString()} • ${booking.driver ? `Водитель: ${booking.driver.first_name} ${booking.driver.last_name}` : 'Водитель не назначен'}
                        </p>
                    </div>
                    
                    <form id="review-form">
                        <div class="rating-input">
                            <label style="font-weight: 500; margin-bottom: 8px; display: block;">Оценка поездки</label>
                            <div class="rating-stars">
                                <input type="radio" id="star1" name="rating" value="1">
                                <label for="star1">★</label>
                                <input type="radio" id="star2" name="rating" value="2">
                                <label for="star2">★</label>
                                <input type="radio" id="star3" name="rating" value="3">
                                <label for="star3">★</label>
                                <input type="radio" id="star4" name="rating" value="4">
                                <label for="star4">★</label>
                                <input type="radio" id="star5" name="rating" value="5">
                                <label for="star5">★</label>
                            </div>
                            <div class="rating-text" id="rating-description">
                                Выберите оценку от 1 до 5 звезд
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label style="font-weight: 500; margin-bottom: 8px; display: block;">Комментарий (необязательно)</label>
                            <textarea 
                                id="review-comment" 
                                name="comment" 
                                class="review-textarea" 
                                placeholder="Расскажите о вашей поездке... Что понравилось или что можно улучшить?"
                                rows="4"
                            ></textarea>
                        </div>
                        
                        <div class="review-actions">
                            <button type="button" class="btn btn-outline" id="cancel-review">Отмена</button>
                            <button type="submit" class="btn btn-primary" id="submit-review">Отправить отзыв</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Обработчики для звезд рейтинга
        const stars = modal.querySelectorAll('input[name="rating"]');
        const ratingDescription = modal.querySelector('#rating-description');

        const ratingTexts = {
            5: 'Плохо - Поездка была некомфортной',
            4: 'Удовлетворительно - Есть что улучшить',
            3: 'Хорошо - Нормальная поездка',
            2: 'Очень хорошо - Понравилась поездка',
            1: 'Отлично - Прекрасная поездка!'
        };

        stars.forEach(star => {
            star.addEventListener('change', (e) => {
                const rating = parseInt(e.target.value);
                ratingDescription.textContent = ratingTexts[rating] || 'Выберите оценку от 1 до 5 звезд';
            });
        });

        // Обработчики модального окна
        const closeModal = () => modal.remove();

        modal.querySelector('.close-modal').addEventListener('click', closeModal);
        modal.querySelector('#cancel-review').addEventListener('click', closeModal);

        modal.querySelector('#review-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.submitReview(bookingId, modal);
        });
    }

    async submitReview(bookingId, modal) {
        const formData = new FormData(modal.querySelector('#review-form'));
        const rating = formData.get('rating');
        const comment = formData.get('comment');

        if (!rating) {
            this.app.uiManager.showNotification('Пожалуйста, выберите оценку', 'error');
            return;
        }

        try {
            const response = await fetch(`${this.app.apiBase}/bookings/${bookingId}/review`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    rating: parseInt(rating),
                    comment: comment || ''
                })
            });

            if (response.ok) {
                const result = await response.json();
                this.app.uiManager.showNotification('Отзыв успешно сохранен!', 'success');
                modal.remove();
                this.app.bookingManager.loadMyBookings();
            } else {
                const error = await response.json();
                this.app.uiManager.showNotification('Ошибка сохранения отзыва: ' + (error.error || 'неизвестная ошибка'), 'error');
            }
        } catch (error) {
            console.error('❌ Ошибка сети при отправке отзыва:', error);
            this.app.uiManager.showNotification('Ошибка сети', 'error');
        }
    }
}
// Запуск приложения
document.addEventListener('DOMContentLoaded', () => {
    new MarshrutkaApp();
});