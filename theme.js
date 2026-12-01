(() => {
    const key = 'yofuria-color-theme';
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    let preference = 'system';
    let picker;

    function readPreference() {
        try {
            const saved = window.localStorage.getItem(key);
            preference = saved === 'light' || saved === 'dark' ? saved : 'system';
        } catch {
            // Keep the in-memory preference when storage is unavailable.
        }
    }

    function applyTheme() {
        const dark = preference === 'dark' || (preference === 'system' && system.matches);
        root.dataset.theme = dark ? 'dark' : 'light';
        if (picker) picker.querySelector(`input[value="${preference}"]`).checked = true;
    }

    // Set the palette in the head so navigation doesn't flash the other theme.
    readPreference();
    applyTheme();

    document.addEventListener('DOMContentLoaded', () => {
        picker = document.querySelector('.ah-theme-picker');
        if (!picker) return;
        applyTheme();
        picker.hidden = false;
        picker.addEventListener('change', event => {
            preference = event.target.value;
            applyTheme();
            try {
                window.localStorage.setItem(key, preference);
            } catch {
                // Keep the selection in memory for this visit.
            }
        });
    });

    system.addEventListener('change', applyTheme);
    window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) {
            readPreference();
            applyTheme();
        }
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            readPreference();
            applyTheme();
        }
    });
})();
