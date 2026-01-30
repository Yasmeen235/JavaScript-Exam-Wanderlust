export class Router {
    constructor(routes, defaultView = 'dashboard') {
        this.routes = routes;
        this.defaultView = defaultView;
        this.currentView = null;

        window.addEventListener('popstate', (e) => {
            const view = this.getViewFromUrl() || this.defaultView;
            this.navigateTo(view, false);
        });

        
        window.addEventListener('hashchange', () => {
            const view = this.getViewFromUrl() || this.defaultView;
            if (this.currentView !== view) {
                this.navigateTo(view, false);
            }
        });
    }

    getViewFromUrl() {
        const hash = window.location.hash;
        if (!hash) return null;
        return hash.replace('#/', '') || null;
    }

    init() {
        const initialView = this.getViewFromUrl() || this.defaultView;
        this.navigateTo(initialView, true);
    }

    navigateTo(viewId, pushState = true) {
        if (this.currentView === viewId) return;

  
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

        
        const viewElement = document.getElementById(`${viewId}-view`);
        if (viewElement) {
            viewElement.classList.add('active');
            this.currentView = viewId;

            
            const navItem = document.querySelector(`.nav-item[data-view="${viewId}"]`);
            if (navItem) navItem.classList.add('active');

            
            if (pushState) {
                const url = viewId === 'dashboard' ? '#/' : `#/${viewId}`;
                window.history.pushState({ view: viewId }, '', url);
            }

            
            window.dispatchEvent(new CustomEvent('viewChanged', { detail: { viewId } }));

            
            this.updateTitle(viewId);
        } else {
            console.warn(`View ${viewId} not found, falling back to dashboard`);
            if (viewId !== 'dashboard') this.navigateTo('dashboard');
        }
    }

    updateTitle(viewId) {
        const titleMap = {
            'dashboard': 'Dashboard',
            'holidays': 'Public Holidays',
            'events': 'Local Events',
            'weather': 'Weather Forecast',
            'long-weekends': 'Long Weekends',
            'currency': 'Currency Converter',
            'sun-times': 'Sun Times',
            'my-plans': 'My Travel Plans'
        };

        const pageTitle = document.getElementById('page-title');
        if (pageTitle) pageTitle.textContent = titleMap[viewId] || 'Wanderlust';
        document.title = `Wanderlust - ${titleMap[viewId] || 'Travel Planner'}`;
    }
}
