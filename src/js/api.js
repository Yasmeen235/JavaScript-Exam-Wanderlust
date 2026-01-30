export class ApiService {
    constructor() {
        this.nagerBaseUrl = 'https://date.nager.at/api/v3';
        this.openMeteoBaseUrl = 'https://api.open-meteo.com/v1';
        this.ticketmasterBaseUrl = 'https://app.ticketmaster.com/discovery/v2';
        this.exchangeRateBaseUrl = 'https://open.er-api.com/v6/latest';
        this.restCountriesBaseUrl = 'https://restcountries.com/v3.1';
        this.ticketmasterKey = '7elSSTqcSryXoGWN1zXOpqJ0Oer4B7Hk'; 
    }

    async fetchJson(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            return await response.json();
        } catch (error) {
            console.error(`Fetch error for ${url}:`, error);
            return null;
        }
    }

    
    async getAvailableCountries() {
        return this.fetchJson(`${this.nagerBaseUrl}/AvailableCountries`);
    }

    async getPublicHolidays(year, countryCode) {
        return this.fetchJson(`${this.nagerBaseUrl}/PublicHolidays/${year}/${countryCode}`);
    }

    async getLongWeekends(year, countryCode) {
        return this.fetchJson(`${this.nagerBaseUrl}/LongWeekend/${year}/${countryCode}`);
    }

    async getWeatherForecast(lat, lng) {
        const url = `${this.openMeteoBaseUrl}/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,uv_index&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant&timezone=auto`;
        return this.fetchJson(url);
    }

    async getEvents(city, countryCode) {
        const url = `${this.ticketmasterBaseUrl}/events.json?apikey=${this.ticketmasterKey}&city=${city}&countryCode=${countryCode}`;
        return this.fetchJson(url);
    }

    async getExchangeRates(baseCurrency = 'USD') {
        const url = `${this.exchangeRateBaseUrl}/${baseCurrency}`;
        return this.fetchJson(url);
    }

    async getCountryInfo(countryCode) {
        return this.fetchJson(`${this.restCountriesBaseUrl}/alpha/${countryCode}`);
    }

    async getSunTimes(lat, lng) {
        return this.fetchJson(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&formatted=0`);
    }
}
