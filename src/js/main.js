import { ApiService } from './api.js';
import { State } from './state.js';
import { Router } from './router.js';
import { Views } from './views.js';

class App {
    constructor() {
        this.api = new ApiService();
        this.state = new State();
        this.views = new Views(this.api, this.state);

        
        this.router = new Router([
            'dashboard', 'holidays', 'events', 'weather',
            'long-weekends', 'currency', 'sun-times', 'my-plans'
        ]);

        window.router = this.router;

        this.countryList = [];
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.populateCountrySelectors();
        this.router.init();
        this.updateStatsBadge();
    }

    setupEventListeners() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const viewId = item.getAttribute('data-view');
                this.router.navigateTo(viewId);
            });
        });

        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');

        const toggleSidebar = () => {
            sidebar.classList.toggle('active');
            overlay.classList.toggle('hidden');
        };

        mobileMenuBtn?.addEventListener('click', toggleSidebar);
        overlay?.addEventListener('click', toggleSidebar);

        const searchBtn = document.getElementById('global-search-btn');
        searchBtn?.addEventListener('click', () => {
            this.handleGlobalSearch();
        });

        document.querySelectorAll('.plan-filter').forEach(filter => {
            filter.addEventListener('click', () => {
                document.querySelectorAll('.plan-filter').forEach(f => f.classList.remove('active'));
                filter.classList.add('active');
                const filterType = filter.getAttribute('data-filter');
                this.filterPlans(filterType);
            });
        });

        document.getElementById('clear-all-plans-btn')?.addEventListener('click', () => {
            Swal.fire({
                title: 'Clear All Plans?',
                text: 'Are you sure you want to remove ALL your saved plans? This action cannot be undone.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Yes, clear all!',
                cancelButtonText: 'Cancel',
                reverseButtons: true,
                customClass: {
                    confirmButton: 'swal-confirm-btn',
                    cancelButton: 'swal-cancel-btn'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    this.state.clearPlans();
                    this.views.renderMyPlans();
                    Swal.fire({
                        title: 'Cleared!',
                        text: 'All plans have been removed.',
                        icon: 'success',
                        confirmButtonColor: 'var(--primary-500)',
                        customClass: {
                            confirmButton: 'swal-confirm-btn'
                        }
                    });
                }
            });
        });

        window.addEventListener('viewChanged', (e) => {
            this.handleViewChange(e.detail.viewId);
            if (sidebar && sidebar.classList.contains('active')) toggleSidebar();
        });

        window.addEventListener('plansUpdated', () => {
            this.updateStatsBadge();
        });

        this.startClock();
    }

    async populateCountrySelectors() {
        const countries = await this.api.getAvailableCountries();
        if (!countries) return;

        this.countryList = countries.sort((a, b) => a.name.localeCompare(b.name));

        const optionsContainer = document.getElementById('country-options');
        const countryHiddenInput = document.getElementById('global-country');
        const triggerText = document.getElementById('country-trigger-text');
        const triggerFlag = document.getElementById('country-trigger-flag');

        if (!optionsContainer) return;

        const currentCode = this.state.get('selectedCountry').code;
        const currentCountry = this.countryList.find(c => c.countryCode === currentCode) || this.countryList[0];

        this.renderCountryOptions(this.countryList);

        if (currentCountry) {
            this.selectCountryItem(currentCountry.countryCode, currentCountry.name);
        }

        this.setupCustomCountrySelect();

        if (currentCode) {
            this.updateCitySelector(currentCode);
        }
    }

    renderCountryOptions(countries) {
        const optionsContainer = document.getElementById('country-options');
        if (!optionsContainer) return;

        if (countries.length === 0) {
            optionsContainer.innerHTML = '<div class="custom-select-option no-results">No countries found</div>';
            return;
        }

        optionsContainer.innerHTML = countries.map(c => `
            <div class="custom-select-option" data-value="${c.countryCode}" data-name="${c.name}">
                <img src="https://flagcdn.com/w40/${c.countryCode.toLowerCase()}.png" class="flag-img" alt="${c.name}">
                <span class="country-name">${c.name}</span>
                <span class="country-code">${c.countryCode}</span>
            </div>
        `).join('');

        optionsContainer.querySelectorAll('.custom-select-option').forEach(opt => {
            opt.onclick = () => {
                const code = opt.getAttribute('data-value');
                const name = opt.getAttribute('data-name');
                this.selectCountryItem(code, name);
                this.closeCountryDropdown();
            };
        });
    }

    selectCountryItem(code, name) {
        const countryHiddenInput = document.getElementById('global-country');
        const triggerText = document.getElementById('country-trigger-text');
        const triggerFlag = document.getElementById('country-trigger-flag');

        if (countryHiddenInput) countryHiddenInput.value = code;
        if (triggerText) triggerText.textContent = name;
        if (triggerFlag) {
            triggerFlag.innerHTML = `<img src="https://flagcdn.com/w40/${code.toLowerCase()}.png" class="flag-img" alt="${name}">`;
        }

        document.querySelectorAll('.custom-select-option').forEach(opt => {
            opt.classList.toggle('selected', opt.getAttribute('data-value') === code);
        });

        this.updateCitySelector(code);
    }

    setupCustomCountrySelect() {
        const trigger = document.getElementById('country-select-trigger');
        const searchInput = document.getElementById('country-search-input');
        const wrapper = document.getElementById('country-select-wrapper');

        if (!trigger || !searchInput) return;

        trigger.onclick = (e) => {
            e.stopPropagation();
            this.toggleCountryDropdown();
        };

        searchInput.onclick = (e) => e.stopPropagation();

        searchInput.oninput = (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = this.countryList.filter(c =>
                c.name.toLowerCase().includes(term) ||
                c.countryCode.toLowerCase().includes(term)
            );
            this.renderCountryOptions(filtered);
        };

        document.addEventListener('click', (e) => {
            if (!wrapper.contains(e.target)) {
                this.closeCountryDropdown();
            }
        });
    }

    toggleCountryDropdown() {
        const trigger = document.getElementById('country-select-trigger');
        const dropdown = document.getElementById('country-select-dropdown');
        const searchInput = document.getElementById('country-search-input');

        trigger.classList.toggle('open');
        dropdown.classList.toggle('open');

        if (dropdown.classList.contains('open')) {
            searchInput.focus();
        }
    }

    closeCountryDropdown() {
        const trigger = document.getElementById('country-select-trigger');
        const dropdown = document.getElementById('country-select-dropdown');
        const searchInput = document.getElementById('country-search-input');

        trigger?.classList.remove('open');
        dropdown?.classList.remove('open');
        if (searchInput) searchInput.value = '';
        this.renderCountryOptions(this.countryList); 
    }

    async updateCitySelector(countryCode) {
        const citySelect = document.getElementById('global-city');
        if (!citySelect || !countryCode) return;

        citySelect.innerHTML = '<option value="">Loading cities...</option>';

        try {
            const countryData = await this.api.getCountryInfo(countryCode);
            const country = Array.isArray(countryData) ? countryData[0] : countryData;

            if (country && country.capital) {
                citySelect.innerHTML = country.capital.map(city =>
                    `<option value="${city}" selected>${city}</option>`
                ).join('');
            } else {
                citySelect.innerHTML = '<option value="">Capital not found</option>';
            }
        } catch (error) {
            console.error('Error fetching cities:', error);
            citySelect.innerHTML = '<option value="">Error loading cities</option>';
        }
    }

    handleGlobalSearch() {
        const countryInput = document.getElementById('global-country');
        const citySelect = document.getElementById('global-city');
        const yearSelect = document.getElementById('global-year');
        const triggerText = document.getElementById('country-trigger-text');

        const countryCode = countryInput.value;
        const countryName = triggerText.textContent;
        const city = citySelect.value || 'Capital';
        const year = yearSelect.value;

        if (!countryCode) {
            Swal.fire({
                icon: 'warning',
                title: 'Selection Required',
                text: 'Please select a country to explore.',
                confirmButtonColor: 'var(--primary-500)'
            });
            return;
        }

        this.state.set('selectedCountry', { code: countryCode, name: countryName });
        this.state.set('selectedCity', city);
        this.state.set('selectedYear', year);

        const flagImg = document.getElementById('selected-country-flag');
        const countryNameEl = document.getElementById('selected-country-name');
        const cityNameEl = document.getElementById('selected-city-name');

        if (flagImg) flagImg.src = `https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`;
        if (countryNameEl) countryNameEl.textContent = countryName;
        if (cityNameEl) cityNameEl.textContent = `• ${city}`;

        this.views.showToast(`Destination updated to ${countryName}`, 'success');
        this.handleViewChange(this.router.currentView);
        this.views.renderDashboard();
    }

    handleViewChange(viewId) {
        switch (viewId) {
            case 'dashboard':
                this.views.renderDashboard();
                break;
            case 'holidays':
                this.views.renderHolidays();
                break;
            case 'weather':
                this.views.renderWeather();
                break;
            case 'events':
                this.views.renderEvents();
                break;
            case 'my-plans':
                this.views.renderMyPlans();
                break;
            case 'currency':
                this.views.renderCurrency();
                break;
            case 'sun-times':
                this.views.renderSunTimes();
                break;
            case 'long-weekends':
                this.views.renderLongWeekends();
                break;
        }
    }

    filterPlans(type) {
        const cards = document.querySelectorAll('.plan-card');
        cards.forEach(card => {
            if (type === 'all' || card.getAttribute('data-type') === type) {
                card.classList.remove('hidden');
            } else {
                card.classList.add('hidden');
            }
        });
    }

    updateStatsBadge() {
        const count = this.state.get('savedPlans').length;
        const badge = document.getElementById('plans-count');
        const statSaved = document.getElementById('stat-saved');

        if (badge) {
            badge.textContent = count;
            badge.classList.toggle('hidden', count === 0);
        }
        if (statSaved) statSaved.textContent = count;
    }

    startClock() {
        const clockEl = document.getElementById('current-datetime');
        const update = () => {
            if (clockEl) {
                const now = new Date();
                clockEl.textContent = now.toLocaleString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                });
            }
        };
        update();
        setInterval(update, 1000);
    }
}


document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
