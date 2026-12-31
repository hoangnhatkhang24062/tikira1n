const themeToggle = document.querySelector('.theme-toggle');
const themeIcon = document.querySelector('.theme-icon');

function setTheme(light) {
    document.body.classList.toggle('light', light);
    themeIcon.textContent = light ? '☾' : '☀';
    themeToggle.setAttribute('aria-label', light ? 'Chuyển giao diện tối' : 'Chuyển giao diện sáng');
    themeToggle.setAttribute('aria-pressed', String(light));
}

try {
    setTheme(localStorage.getItem('tikira1n-theme') === 'light');
} catch {
    setTheme(false);
}

themeToggle.addEventListener('click', () => {
    const light = !document.body.classList.contains('light');
    setTheme(light);
    try {
        localStorage.setItem('tikira1n-theme', light ? 'light' : 'dark');
    } catch {
        // The theme still works when browser storage is unavailable.
    }
});
