export class Views {
  constructor(api, state) {
    this.api = api;
    this.state = state;
    this.loadingOverlay = document.getElementById('loading-overlay');
  }

  showLoading(text = 'Loading...') {
    const loadingText = document.getElementById('loading-text');
    if (loadingText) loadingText.textContent = text;
    this.loadingOverlay?.classList.remove('hidden');
  }

  hideLoading() {
    this.loadingOverlay?.classList.add('hidden');
  }

  showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 500);
    }, 3000);
  }

  
  async renderDashboard() {
    this.showLoading('Fetching country data...');
    const countryCode = this.state.get('selectedCountry').code;
    const stats = await this.api.getCountryInfo(countryCode);

    if (stats) {
      const country = Array.isArray(stats) ? stats[0] : stats;
      this.updateCountryInfo(country);
      this.updateStats(country);
    }
    this.hideLoading();
  }

  updateStats(country) {
    document.getElementById('stat-countries').textContent = '250+'; 
    document.getElementById('stat-holidays').textContent = '16'; 

    const savedPlansCount = this.state.get('savedPlans').length;
    document.getElementById('stat-saved').textContent = savedPlansCount;
    document.getElementById('plans-count').textContent = savedPlansCount;
    document.getElementById('plans-count').classList.toggle('hidden', savedPlansCount === 0);
  }

  updateCountryInfo(country) {
    const container = document.getElementById('dashboard-country-info');
    if (!container) return;

    const currencies = Object.values(country.currencies || {}).map(c => `${c.name} (${c.symbol})`).join(', ');
    const languages = Object.values(country.languages || {}).join(', ');
    const neighbors = country.borders ? country.borders.map(b => `<span class="extra-tag border-tag">${b}</span>`).join('') : 'None';

    container.innerHTML = `
      <div class="dashboard-country-header">
        <img src="${country.flags.png}" alt="${country.name.common}" class="dashboard-country-flag">
        <div class="dashboard-country-title">
          <h3>${country.name.common}</h3>
          <p class="official-name">${country.name.official}</p>
          <span class="region"><i class="fa-solid fa-location-dot"></i> ${country.region} • ${country.subregion}</span>
        </div>
      </div>
      
      <div class="dashboard-local-time">
        <div class="local-time-display">
          <i class="fa-solid fa-clock"></i>
          <span class="local-time-value" id="country-local-time">--:--:--</span>
          <span class="local-time-zone">${country.timezones[0]}</span>
        </div>
      </div>
      
      <div class="dashboard-country-grid">
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-building-columns"></i>
          <span class="label">Capital</span>
          <span class="value">${country.capital ? country.capital[0] : 'N/A'}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-users"></i>
          <span class="label">Population</span>
          <span class="value">${country.population.toLocaleString()}</span>
        </div>
        <div class="dashboard-country-detail">
          <i class="fa-solid fa-ruler-combined"></i>
          <span class="label">Area</span>
          <span class="value">${country.area.toLocaleString()} km²</span>
        </div>
        <div class="dashboard-country-detail">
            <i class="fa-solid fa-globe"></i>
            <span class="label">Continent</span>
            <span class="value">${country.continents[0]}</span>
          </div>
          <div class="dashboard-country-detail">
            <i class="fa-solid fa-phone"></i>
            <span class="label">Calling Code</span>
            <span class="value">${country.idd.root}${country.idd.suffixes?.[0] || ''}</span>
          </div>
          <div class="dashboard-country-detail">
            <i class="fa-solid fa-car"></i>
            <span class="label">Driving Side</span>
            <span class="value" style="text-transform: capitalize;">${country.car.side}</span>
          </div>
          <div class="dashboard-country-detail">
            <i class="fa-solid fa-calendar-days"></i>
            <span class="label">Week Starts</span>
            <span class="value" style="text-transform: capitalize;">${country.startOfWeek}</span>
          </div>
      </div>
      
      <div class="dashboard-country-extras">
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-coins"></i> Currency</h4>
          <div class="extra-tags">
            <span class="extra-tag">${currencies}</span>
          </div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-language"></i> Languages</h4>
          <div class="extra-tags">
            <span class="extra-tag">${languages}</span>
          </div>
        </div>
        <div class="dashboard-country-extra">
          <h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>
          <div class="extra-tags">
            ${neighbors}
          </div>
        </div>
      </div>
      
      <div class="dashboard-country-actions">
        <a href="https://www.google.com/maps/place/${country.name.common}" target="_blank" class="btn-map-link">
          <i class="fa-solid fa-map"></i> View on Google Maps
        </a>
      </div>
    `;

    
    this.updateLocalTime(country.timezones[0]);
  }

  updateLocalTime(timezone) {
    const update = () => {
      const timeEl = document.getElementById('country-local-time');
      if (!timeEl) return;

      const now = new Date();
      timeEl.textContent = now.toLocaleTimeString();
    };
    update();
    if (this.timeRefreshInterval) clearInterval(this.timeRefreshInterval);
    this.timeRefreshInterval = setInterval(update, 1000);
  }

  async renderHolidays() {
    this.showLoading('Fetching holidays...');
    const country = this.state.get('selectedCountry');
    const year = this.state.get('selectedYear');

    
    const selectionBadge = document.querySelector('#holidays-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
            <img src="https://flagcdn.com/w40/${country.code.toLowerCase()}.png" alt="${country.name}" class="selection-flag">
            <span>${country.name}</span>
            <span class="selection-year">${year}</span>
        `;
    }

    const holidays = await this.api.getPublicHolidays(year, country.code);
    const container = document.getElementById('holidays-content');

    if (holidays && holidays.length > 0) {
      document.getElementById('stat-holidays').textContent = holidays.length;
      container.innerHTML = holidays.map(h => this.createHolidayCard(h)).join('');
      this.addHolidaysListeners(holidays);
    } else {
      container.innerHTML = `<div class="empty-state"><h3>No holidays found for this selection.</h3></div>`;
    }
    this.hideLoading();
  }

  createHolidayCard(holiday) {
    const date = new Date(holiday.date);
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'short' });
    const dayName = date.toLocaleString('default', { weekday: 'long' });
    const isSaved = this.state.get('savedPlans').some(p => p.id === `holiday-${holiday.date}-${holiday.name}`);

    return `
      <div class="holiday-card">
        <div class="holiday-card-header">
          <div class="holiday-date-box"><span class="day">${day}</span><span class="month">${month}</span></div>
          <button class="holiday-action-btn ${isSaved ? 'active' : ''}" data-id="holiday-${holiday.date}-${holiday.name}">
            <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
          </button>
        </div>
        <h3>${holiday.localName || holiday.name}</h3>
        <p class="holiday-name">${holiday.name}</p>
        <div class="holiday-card-footer">
          <span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ${dayName}</span>
          <span class="holiday-type-badge">${holiday.types[0] || 'Public'}</span>
        </div>
      </div>
    `;
  }

  addHolidaysListeners(holidays) {
    const buttons = document.querySelectorAll('#holidays-content .holiday-action-btn');
    buttons.forEach((btn, index) => {
      btn.onclick = () => {
        const holiday = holidays[index];
        const plan = {
          id: `holiday-${holiday.date}-${holiday.name}`,
          type: 'holiday',
          title: holiday.name,
          date: holiday.date,
          location: this.state.get('selectedCountry').name,
          data: holiday
        };

        if (btn.classList.contains('active')) {
          this.state.deletePlan(plan.id);
          btn.classList.remove('active');
          btn.querySelector('i').className = 'fa-regular fa-heart';
          this.showToast('Removed from plans', 'info');
        } else {
          this.state.savePlan(plan);
          btn.classList.add('active');
          btn.querySelector('i').className = 'fa-solid fa-heart';
          this.showToast('Added to plans');
        }
      };
    });
  }

 
  async renderWeather() {
    this.showLoading('Fetching weather forecast...');
    const city = this.state.get('selectedCity');
    const country = this.state.get('selectedCountry');

   
    const selectionBadge = document.querySelector('#weather-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
            <img src="https://flagcdn.com/w40/${country.code.toLowerCase()}.png" alt="${country.name}" class="selection-flag">
            <span>${country.name}</span>
            <span class="selection-city">${city}</span>
        `;
    }

    const countryData = await this.api.getCountryInfo(country.code);
    const latlng = countryData[0].latlng;

    const weather = await this.api.getWeatherForecast(latlng[0], latlng[1]);
    if (weather) {
      this.updateWeatherUI(weather, city);
    }
    this.hideLoading();
  }

  updateWeatherUI(weather, city) {
    const container = document.getElementById('weather-content');
    if (!container) return;

    const current = weather.current;
    const daily = weather.daily;
    const hourly = weather.hourly;

    const weatherCodeMap = {
      0: { desc: 'Clear sky', icon: 'fa-sun' },
      1: { desc: 'Mainly clear', icon: 'fa-cloud-sun' },
      2: { desc: 'Partly cloudy', icon: 'fa-cloud-sun' },
      3: { desc: 'Overcast', icon: 'fa-cloud' },
      45: { desc: 'Fog', icon: 'fa-smog' },
      61: { desc: 'Slight rain', icon: 'fa-cloud-rain' }
    };

    const getW = (code) => weatherCodeMap[code] || { desc: 'Weather', icon: 'fa-cloud' };

    container.innerHTML = `
      <div class="weather-hero-card weather-sunny">
        <div class="weather-location">
          <i class="fa-solid fa-location-dot"></i>
          <span>${city}</span>
          <span class="weather-time">${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
        <div class="weather-hero-main">
          <div class="weather-hero-left">
            <div class="weather-hero-icon"><i class="fa-solid ${getW(current.weather_code).icon}"></i></div>
            <div class="weather-hero-temp">
              <span class="temp-value">${Math.round(current.temperature_2m)}</span>
              <span class="temp-unit">°C</span>
            </div>
          </div>
          <div class="weather-hero-right">
            <div class="weather-condition">${getW(current.weather_code).desc}</div>
            <div class="weather-feels">Feels like ${Math.round(current.apparent_temperature)}°C</div>
            <div class="weather-high-low">
              <span class="high"><i class="fa-solid fa-arrow-up"></i> ${Math.round(daily.temperature_2m_max[0])}°</span>
              <span class="low"><i class="fa-solid fa-arrow-down"></i> ${Math.round(daily.temperature_2m_min[0])}°</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="weather-details-grid">
        <div class="weather-detail-card">
          <div class="detail-icon humidity"><i class="fa-solid fa-droplet"></i></div>
          <div class="detail-info">
            <span class="detail-label">Humidity</span>
            <span class="detail-value">${current.relative_humidity_2m}%</span>
          </div>
          <div class="detail-bar">
            <div class="detail-bar-fill" style="width: ${current.relative_humidity_2m}%"></div>
          </div>
        </div>

        
        <div class="weather-detail-card">
          <div class="detail-icon wind"><i class="fa-solid fa-wind"></i></div>
          <div class="detail-info">
            <span class="detail-label">Wind</span>
            <span class="detail-value">${Math.round(current.wind_speed_10m)} km/h</span>
            <span class="detail-extra">${this.getWindDir(current.wind_direction_10m)}</span>
          </div>
        </div>

        
        <div class="weather-detail-card">
          <div class="detail-icon uv"><i class="fa-solid fa-sun"></i></div>
          <div class="detail-info">
            <span class="detail-label">UV Index</span>
            <span class="detail-value">${Math.round(current.uv_index)}</span>
          </div>
          <div class="uv-level-wrapper">
            <span class="uv-level ${this.getUVLevel(current.uv_index).class}">${this.getUVLevel(current.uv_index).text}</span>
          </div>
        </div>

        
        <div class="weather-detail-card">
          <div class="detail-icon precip"><i class="fa-solid fa-cloud-rain"></i></div>
          <div class="detail-info">
            <span class="detail-label">Precipitation</span>
            <span class="detail-value">${daily.precipitation_probability_max[0]}%</span>
            <span class="detail-extra">${daily.precipitation_sum[0]}mm expected</span>
          </div>
        </div>

        
        <div class="weather-detail-card sunrise-sunset">
          <div class="sun-times-visual" style="--sun-progress: ${this.calculateSunProgress(daily.sunrise[0], daily.sunset[0])}%">
            <div class="sun-time sunrise">
              <span class="sun-label">Sunrise</span>
              <span class="sun-value">${new Date(daily.sunrise[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="sun-arc">
              <div class="sun-arc-path"></div>
              <div class="sun-position"></div>
            </div>
            <div class="sun-time sunset">
              <span class="sun-label">Sunset</span>
              <span class="sun-value">${new Date(daily.sunset[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-clock"></i> Hourly Forecast</h3>
        <div class="hourly-scroll">
            ${hourly.time.slice(0, 24).map((time, i) => `
                <div class="hourly-item ${i === 0 ? 'now' : ''}">
                    <span class="hourly-time">${new Date(time).getHours()}:00</span>
                    <div class="hourly-icon"><i class="fa-solid ${getW(hourly.weather_code[i]).icon}"></i></div>
                    <span class="hourly-temp">${Math.round(hourly.temperature_2m[i])}°</span>
                </div>
            `).join('')}
        </div>
      </div>

      <div class="weather-section">
        <h3 class="weather-section-title"><i class="fa-solid fa-calendar-week"></i> 7-Day Forecast</h3>
        <div class="forecast-list">
            ${daily.time.map((time, i) => `
                <div class="forecast-day ${i === 0 ? 'today' : ''}">
                    <div class="forecast-day-name"><span class="day-label">${i === 0 ? 'Today' : new Date(time).toLocaleDateString('en-US', { weekday: 'short' })}</span><span class="day-date">${new Date(time).getDate()} ${new Date(time).toLocaleString('default', { month: 'short' })}</span></div>
                    <div class="forecast-icon"><i class="fa-solid ${getW(daily.weather_code[i]).icon}"></i></div>
                    <div class="forecast-temps"><span class="temp-max">${Math.round(daily.temperature_2m_max[i])}°</span><span class="temp-min">${Math.round(daily.temperature_2m_min[i])}°</span></div>
                    <div class="forecast-precip">
                        ${daily.precipitation_probability_max[i] > 0 ? `<i class="fa-solid fa-droplet"></i><span>${daily.precipitation_probability_max[i]}%</span>` : ''}
                    </div>
                </div>
            `).join('')}
        </div>
      </div>
    `;
  }

  
  async renderEvents() {
    this.showLoading('Fetching events...');
    const city = this.state.get('selectedCity');
    const country = this.state.get('selectedCountry');

   
    const selectionBadge = document.querySelector('#events-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
            <img src="https://flagcdn.com/w40/${country.code.toLowerCase()}.png" alt="${country.name}" class="selection-flag">
            <span>${country.name}</span>
            <span class="selection-city">${city}</span>
        `;
    }

    const data = await this.api.getEvents(city, country.code);
    const container = document.getElementById('events-content');

    if (data && data._embedded && data._embedded.events) {
      container.innerHTML = data._embedded.events.map(e => this.createEventCard(e)).join('');
      this.addEventsListeners(data._embedded.events);
    } else {
      container.innerHTML = `<div class="empty-state"><h3>No events found in ${city} for this period.</h3></div>`;
    }
    this.hideLoading();
  }

  createEventCard(event) {
    const isSaved = this.state.get('savedPlans').some(p => p.id === `event-${event.id}`);
    const imageUrl = event.images[0]?.url || 'https://via.placeholder.com/400x200?text=No+Image';
    const date = event.dates.start.localDate;
    const time = event.dates.start.localTime || '';

    return `
      <div class="event-card">
        <div class="event-card-image">
          <img src="${imageUrl}" alt="${event.name}">
          <span class="event-card-category">${event.classifications?.[0]?.segment?.name || 'Event'}</span>
          <button class="event-card-save ${isSaved ? 'active' : ''}"><i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-heart"></i></button>
        </div>
        <div class="event-card-body">
          <h3>${event.name}</h3>
          <div class="event-card-info">
            <div><i class="fa-regular fa-calendar"></i>${date} ${time}</div>
            <div><i class="fa-solid fa-location-dot"></i>${event._embedded?.venues?.[0]?.name || 'Venue'}, ${event._embedded?.venues?.[0]?.city?.name || ''}</div>
          </div>
          <div class="event-card-footer">
            <button class="btn-event-save ${isSaved ? 'active' : ''}"><i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-heart"></i> ${isSaved ? 'Saved' : 'Save'}</button>
            <a href="${event.url}" target="_blank" class="btn-buy-ticket"><i class="fa-solid fa-ticket"></i> Buy Tickets</a>
          </div>
        </div>
      </div>
    `;
  }

  addEventsListeners(events) {
    const cards = document.querySelectorAll('#events-content .event-card');
    cards.forEach((card, index) => {
      const btnSave = card.querySelector('.btn-event-save');
      const iconBtn = card.querySelector('.event-card-save');

      const toggle = () => {
        const event = events[index];
        const plan = {
          id: `event-${event.id}`,
          type: 'event',
          title: event.name,
          date: event.dates.start.localDate,
          location: event._embedded?.venues?.[0]?.name || 'Unknown',
          data: event
        };

        const isActive = btnSave.classList.contains('active');
        if (isActive) {
          this.state.deletePlan(plan.id);
          btnSave.classList.remove('active');
          iconBtn.classList.remove('active');
          btnSave.innerHTML = '<i class="fa-regular fa-heart"></i> Save';
          iconBtn.innerHTML = '<i class="fa-regular fa-heart"></i>';
          this.showToast('Removed from plans', 'info');
        } else {
          this.state.savePlan(plan);
          btnSave.classList.add('active');
          iconBtn.classList.add('active');
          btnSave.innerHTML = '<i class="fa-solid fa-heart"></i> Saved';
          iconBtn.innerHTML = '<i class="fa-solid fa-heart"></i>';
          this.showToast('Added to plans');
        }
      };

      btnSave.onclick = toggle;
      iconBtn.onclick = toggle;
    });
  }

  renderMyPlans() {
    const plans = this.state.get('savedPlans');
    const container = document.getElementById('plans-content');
    document.getElementById('filter-all-count').textContent = plans.length;
    document.getElementById('filter-holiday-count').textContent = plans.filter(p => p.type === 'holiday').length;
    document.getElementById('filter-event-count').textContent = plans.filter(p => p.type === 'event').length;
    document.getElementById('filter-lw-count').textContent = plans.filter(p => p.type === 'longweekend').length;

    if (plans.length === 0) {
      container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
                <h3>No Saved Plans Yet</h3>
                <p>Start exploring and save holidays, events, or long weekends you like!</p>
                <button class="btn-primary" id="start-exploring-btn">
                <i class="fa-solid fa-compass"></i> Start Exploring
                </button>
            </div>
        `;
      document.getElementById('start-exploring-btn').onclick = () => window.router.navigateTo('dashboard');
      return;
    }

    container.innerHTML = plans.map(p => this.createPlanCard(p)).join('');
    this.addPlansListeners();
  }

  createPlanCard(plan) {
    const typeLabel = plan.type === 'longweekend' ? 'LONG WEEKEND' : plan.type.toUpperCase();

    let dateStr = plan.date;
    let infoStr = plan.location;
    let title = plan.title;

    if (plan.type === 'longweekend' && plan.data) {
      const start = new Date(plan.data.startDate);
      const end = new Date(plan.data.endDate);
      dateStr = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      infoStr = plan.data.needBridgeDay ? 'Bridge day needed' : 'No extra days off needed';
      title = `${plan.data.dayCount} Day Long Weekend`;
    }

    return `
      <div class="plan-card" data-type="${plan.type}">
        <div class="plan-card-tag ${plan.type}">${typeLabel}</div>
        <div class="plan-card-content-wrapper">
          <h3 class="plan-card-title">${title}</h3>
          <div class="plan-card-info-rows">
            <div class="info-row">
              <i class="fa-regular fa-calendar"></i>
              <span>${dateStr}</span>
            </div>
            <div class="info-row">
              <i class="fa-solid fa-circle-info"></i>
              <span>${infoStr}</span>
            </div>
          </div>
          <button class="delete-plan-btn" data-id="${plan.id}">
            <i class="fa-solid fa-trash"></i> Remove
          </button>
        </div>
      </div>
    `;
  }

  addPlansListeners() {
    const deleteBtns = document.querySelectorAll('.delete-plan-btn');
    deleteBtns.forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-id');

        Swal.fire({
          title: 'Remove Plan?',
          text: 'Are you sure you want to remove this plan?',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#ef4444',
          cancelButtonColor: '#64748b',
          confirmButtonText: 'Yes, remove it!',
          cancelButtonText: 'Cancel',
          reverseButtons: true,
          customClass: {
            confirmButton: 'swal-confirm-btn',
            cancelButton: 'swal-cancel-btn'
          }
        }).then((result) => {
          if (result.isConfirmed) {
            this.state.deletePlan(id);
            this.renderMyPlans();

            Swal.fire({
              title: 'Removed!',
              text: 'The plan has been removed.',
              icon: 'success',
              confirmButtonColor: 'var(--primary-500)',
              customClass: {
                confirmButton: 'swal-confirm-btn'
              }
            });
          }
        });
      };
    });
  }

  async renderCurrency() {
    this.showLoading('Fetching exchange rates...');
    const fromSelect = document.getElementById('currency-from');
    const toSelect = document.getElementById('currency-to');
    const amountInput = document.getElementById('currency-amount');
    const resultContainer = document.getElementById('currency-result');
    const popularGrid = document.getElementById('popular-currencies');
    const convertBtn = document.getElementById('convert-btn');
    const swapBtn = document.getElementById('swap-currencies-btn');
    const fallbackCurrencies = ['USD', 'EUR', 'GBP', 'EGP', 'AED', 'SAR', 'JPY', 'CAD', 'INR', 'AUD', 'CHF', 'CNY'];

  
    const data = await this.api.getExchangeRates('USD');
    let currencies = fallbackCurrencies;
    let rates = {};

    if (data && data.rates) {
      rates = data.rates;
      currencies = Object.keys(rates);
    }

    
    if (fromSelect && toSelect) {
      const fromVal = fromSelect.value || 'USD';
      const toVal = toSelect.value || 'EGP';

      const optionsHtml = currencies.map(c => `<option value="${c}">${c}</option>`).join('');
      fromSelect.innerHTML = optionsHtml;
      toSelect.innerHTML = optionsHtml;

      fromSelect.value = fromVal;
      toSelect.value = toVal;
    }

    
    if (popularGrid && Object.keys(rates).length > 0) {
      const popular = ['EUR', 'GBP', 'EGP', 'AED', 'SAR', 'JPY', 'CAD', 'INR'];
      popularGrid.innerHTML = popular.map(c => `
        <div class="popular-currency-card">
          <img src="https://flagcdn.com/w40/${c.toLowerCase().slice(0, 2)}.png" alt="${c}" class="flag">
          <div class="info"><div class="code">${c}</div></div>
          <div class="rate">${rates[c] ? rates[c].toFixed(4) : 'N/A'}</div>
        </div>
      `).join('');
    }

    
    const convert = async () => {
      const from = fromSelect.value;
      const to = toSelect.value;
      const amount = parseFloat(amountInput.value) || 0;

      if (amount <= 0) {
        this.showToast('Please enter a valid amount.', 'warning');
        return;
      }

      this.showLoading('Converting...');
      const specificData = await this.api.getExchangeRates(from);

      if (specificData && specificData.rates) {
        const rate = specificData.rates[to];
        const result = amount * rate;

        if (resultContainer) {
          resultContainer.innerHTML = `
            <div class="conversion-display">
              <div class="conversion-from">
                <span class="amount">${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                <span class="currency-code">${from}</span>
              </div>
              <div class="conversion-equals"><i class="fa-solid fa-equals"></i></div>
              <div class="conversion-to">
                <span class="amount">${result.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span class="currency-code">${to}</span>
              </div>
            </div>
            <div class="exchange-rate-info">
              <p>1 ${from} = ${rate.toFixed(4)} ${to}</p>
              <small>Last updated: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</small>
            </div>
          `;
        }
      } else {
        this.showToast('Failed to perform conversion. Please try again.', 'error');
      }
      this.hideLoading();
    };

    if (convertBtn) convertBtn.onclick = convert;
    if (swapBtn) {
      swapBtn.onclick = () => {
        const temp = fromSelect.value;
        fromSelect.value = toSelect.value;
        toSelect.value = temp;
        if (amountInput.value) convert();
      };
    }

    this.hideLoading();
  }

  async renderLongWeekends() {
    this.showLoading('Finding long weekends...');
    const country = this.state.get('selectedCountry');
    const year = this.state.get('selectedYear');

    const selectionBadge = document.querySelector('#long-weekends-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
            <img src="https://flagcdn.com/w40/${country.code.toLowerCase()}.png" alt="${country.name}" class="selection-flag">
            <span>${country.name}</span>
            <span class="selection-year">${year}</span>
        `;
    }

    const weekends = await this.api.getLongWeekends(year, country.code);
    const container = document.getElementById('lw-content');

    if (weekends && weekends.length > 0) {

      const cardsHtml = weekends.map((lw, i) => {
        const start = new Date(lw.startDate);
        const end = new Date(lw.endDate);
        const days = [];
        let curr = new Date(start);
        while (curr <= end) {
          days.push(new Date(curr));
          curr.setDate(curr.getDate() + 1);
        }

        const dateRangeStr = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
        const isSaved = this.state.get('savedPlans').some(p => p.id === `lw-${lw.startDate}`);

        return `
          <div class="lw-premium-card">
            <div class="lw-card-top">
              <div class="lw-days-count">${lw.dayCount} Days</div>
              <button class="lw-save-btn ${isSaved ? 'active' : ''}" data-index="${i}">
                <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
              </button>
            </div>
            
            <div class="lw-card-mid">
              <h3>Long Weekend #${i + 1}</h3>
              <p class="lw-date-range"><i class="fa-regular fa-calendar"></i> ${dateRangeStr}</p>
            </div>

            <div class="lw-status-bar ${lw.needBridgeDay ? 'warning' : 'success'}">
              <i class="fa-solid ${lw.needBridgeDay ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i>
              <span>${lw.needBridgeDay ? 'Requires taking a bridge day off' : 'No extra days off needed!'}</span>
            </div>

            <div class="lw-visual-row">
              ${days.map(date => {
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
          const dayNum = date.getDate();
          const isWeekend = date.getDay() === 0 || date.getDay() === 6;
          return `
                  <div class="lw-day-block ${isWeekend ? 'weekend' : 'workday'}">
                    <span class="day-name">${dayName}</span>
                    <span class="day-num">${dayNum}</span>
                  </div>
                `;
        }).join('')}
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = `
        <div class="lw-layout">
          <div class="lw-cards-list">
            ${cardsHtml}
          </div>
        </div>
      `;

      
      container.querySelectorAll('.lw-save-btn').forEach(btn => {
        btn.onclick = () => {
          const idx = btn.getAttribute('data-index');
          const lw = weekends[idx];
          const plan = {
            id: `lw-${lw.startDate}`,
            type: 'longweekend',
            title: `Long Weekend #${parseInt(idx) + 1}`,
            date: lw.startDate,
            location: country.name,
            data: lw
          };

          if (btn.classList.contains('active')) {
            this.state.deletePlan(plan.id);
            btn.classList.remove('active');
            btn.querySelector('i').className = 'fa-regular fa-heart';
            this.showToast('Removed from plans', 'info');
          } else {
            this.state.savePlan(plan);
            btn.classList.add('active');
            btn.querySelector('i').className = 'fa-solid fa-heart';
            this.showToast('Long weekend saved!');
          }
        };
      });
    } else {
      container.innerHTML = `
        <div class="lw-layout">
          <div class="empty-state">
            <div class="empty-icon"><i class="fa-solid fa-calendar-xmark"></i></div>
            <h3>No long weekends found.</h3>
            <p>Try selecting a different year or country.</p>
          </div>
        </div>
      `;
    }
    this.hideLoading();
  }

  
  async renderSunTimes() {
    this.showLoading('Fetching sun times...');
    const country = this.state.get('selectedCountry');
    const city = this.state.get('selectedCity');

    const countryData = await this.api.getCountryInfo(country.code);
    const latlng = countryData[0].latlng;

  
    const selectionBadge = document.querySelector('#sun-times-view .current-selection-badge');
    if (selectionBadge) {
      selectionBadge.innerHTML = `
            <img src="https://flagcdn.com/w40/${country.code.toLowerCase()}.png" alt="${country.name}" class="selection-flag">
            <span>${country.name}</span>
            <span class="selection-city">${city}</span>
        `;
    }

    const data = await this.api.getSunTimes(latlng[0], latlng[1]);
    const container = document.getElementById('sun-times-content');

    if (data && data.results) {
      const sun = data.results;
      const formatTime = (iso) => {
        const date = new Date(iso);
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      };

      const dayLengthSec = sun.day_length;
      const darknessSec = (24 * 3600) - dayLengthSec;

      const formatDuration = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        return `${h}h ${m}m`;
      };

      const daylightPercent = ((dayLengthSec / (24 * 3600)) * 100).toFixed(1);

      container.innerHTML = `
        <div class="sun-main-card">
          <div class="sun-main-header">
            <div class="sun-location">
              <h2><i class="fa-solid fa-location-dot"></i> ${city}</h2>
              <p>Sun times for your selected location</p>
            </div>
            <div class="sun-date-display">
              <div class="date">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</div>
              <div class="day">${new Date().toLocaleDateString('en-US', { weekday: 'long' })}</div>
            </div>
          </div>
          
          <div class="sun-times-grid">
            <div class="sun-time-card dawn">
              <div class="icon"><i class="fa-solid fa-moon"></i></div>
              <div class="label">Dawn</div>
              <div class="time">${formatTime(sun.civil_twilight_begin)}</div>
              <div class="sub-label">Civil Twilight</div>
            </div>
            <div class="sun-time-card sunrise">
              <div class="icon"><i class="fa-solid fa-sun"></i></div>
              <div class="label">Sunrise</div>
              <div class="time">${formatTime(sun.sunrise)}</div>
              <div class="sub-label">Golden Hour Start</div>
            </div>
            <div class="sun-time-card noon">
              <div class="icon"><i class="fa-solid fa-sun"></i></div>
              <div class="label">Solar Noon</div>
              <div class="time">${formatTime(sun.solar_noon)}</div>
              <div class="sub-label">Sun at Highest</div>
            </div>
            <div class="sun-time-card sunset">
              <div class="icon"><i class="fa-solid fa-sun"></i></div>
              <div class="label">Sunset</div>
              <div class="time">${formatTime(sun.sunset)}</div>
              <div class="sub-label">Golden Hour End</div>
            </div>
            <div class="sun-time-card dusk">
              <div class="icon"><i class="fa-solid fa-moon"></i></div>
              <div class="label">Dusk</div>
              <div class="time">${formatTime(sun.civil_twilight_end)}</div>
              <div class="sub-label">Civil Twilight</div>
            </div>
            <div class="sun-time-card daylight">
              <div class="icon"><i class="fa-solid fa-hourglass-half"></i></div>
              <div class="label">Day Length</div>
              <div class="time">${formatDuration(dayLengthSec)}</div>
              <div class="sub-label">Total Daylight</div>
            </div>
          </div>
        </div>

        <div class="day-length-card">
          <h3><i class="fa-solid fa-chart-pie"></i> Daylight Distribution</h3>
          <div class="day-progress">
            <div class="day-progress-bar">
              <div class="day-progress-fill" style="width: ${daylightPercent}%"></div>
            </div>
          </div>
          <div class="day-length-stats">
            <div class="day-stat">
              <div class="value">${formatDuration(dayLengthSec)}</div>
              <div class="label">Daylight</div>
            </div>
            <div class="day-stat">
              <div class="value">${daylightPercent}%</div>
              <div class="label">of 24 Hours</div>
            </div>
            <div class="day-stat">
              <div class="value">${formatDuration(darknessSec)}</div>
              <div class="label">Darkness</div>
            </div>
          </div>
        </div>
      `;
    }
    this.hideLoading();
  }

  getWindDir(deg) {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return directions[Math.round(deg / 45) % 8];
  }

  getUVLevel(uv) {
    if (uv <= 2) return { text: 'Low', class: 'low' };
    if (uv <= 5) return { text: 'Moderate', class: 'moderate' };
    if (uv <= 7) return { text: 'High', class: 'high' };
    if (uv <= 10) return { text: 'Very High', class: 'very-high' };
    return { text: 'Extreme', class: 'extreme' };
  }

  calculateSunProgress(sunrise, sunset) {
    const now = new Date();
    const start = new Date(sunrise);
    const end = new Date(sunset);

    if (now < start) return 0;
    if (now > end) return 100;

    const total = end - start;
    const current = now - start;
    return Math.round((current / total) * 100);
  }
}
