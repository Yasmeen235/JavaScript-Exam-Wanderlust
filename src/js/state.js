export class State {
    constructor() {
        this.storageKey = 'wanderlust_plans';
        this.state = {
            selectedCountry: JSON.parse(localStorage.getItem('wanderlust_country')) || { code: 'EG', name: 'Egypt' },
            selectedCity: localStorage.getItem('wanderlust_city') || 'Cairo',
            selectedYear: localStorage.getItem('wanderlust_year') || '2026',
            savedPlans: JSON.parse(localStorage.getItem(this.storageKey)) || []
        };
    }

    get(key) {
        return this.state[key];
    }

    set(key, value) {
        this.state[key] = value;
        if (key === 'selectedCountry') {
            localStorage.setItem('wanderlust_country', JSON.stringify(value));
        } else if (key === 'selectedCity') {
            localStorage.setItem('wanderlust_city', value);
        } else if (key === 'selectedYear') {
            localStorage.setItem('wanderlust_year', value);
        }
    }

    savePlan(plan) {
        const exists = this.state.savedPlans.find(p => p.id === plan.id);
        if (exists) return false;

        this.state.savedPlans.push(plan);
        this.persistPlans();
        return true;
    }

    deletePlan(planId) {
        this.state.savedPlans = this.state.savedPlans.filter(p => p.id !== planId);
        this.persistPlans();
    }

    persistPlans() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.state.savedPlans));
        window.dispatchEvent(new CustomEvent('plansUpdated', { detail: this.state.savedPlans }));
    }

    clearPlans() {
        this.state.savedPlans = [];
        this.persistPlans();
    }
}
