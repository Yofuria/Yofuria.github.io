(() => {
    const key = 'yofuria-color-theme';
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    let preference = 'system';
    let picker;
    let activeReveal;

    function readPreference() {
        try {
            const saved = window.localStorage.getItem(key);
            preference = saved === 'light' || saved === 'dark' ? saved : 'system';
        } catch {
            // Keep the in-memory preference when storage is unavailable.
        }
    }

    function resolvedTheme() {
        return preference === 'dark' || (preference === 'system' && system.matches) ? 'dark' : 'light';
    }

    function applyTheme() {
        root.dataset.theme = resolvedTheme();
        if (picker) picker.querySelector(`input[value="${preference}"]`).checked = true;
    }

    function revealTheme(control) {
        activeReveal?.skipTransition();
        if (!document.startViewTransition || reducedMotion.matches || root.dataset.theme === resolvedTheme()) {
            applyTheme();
            return;
        }

        const box = control.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        root.style.setProperty('--theme-origin', `${x}px ${y}px`);
        root.style.setProperty('--theme-radius', `${Math.ceil(radius)}px`);
        root.classList.add('theme-reveal');
        const transition = document.startViewTransition(applyTheme);
        activeReveal = transition;
        transition.finished.then(() => {
            if (activeReveal === transition) {
                root.classList.remove('theme-reveal');
                activeReveal = null;
            }
        });
    }

    // Set the palette in the head so navigation doesn't flash the other theme.
    readPreference();
    applyTheme();

    document.addEventListener('DOMContentLoaded', () => {
        picker = document.querySelector('.ah-theme-picker');
        if (!picker) return;
        if (!document.startViewTransition) root.classList.add('theme-fade');
        applyTheme();
        picker.hidden = false;
        picker.addEventListener('change', event => {
            preference = event.target.value;
            revealTheme(event.target);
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
