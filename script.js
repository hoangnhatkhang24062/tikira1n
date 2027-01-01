// dmg và iso có tên cố định; deb đổi theo phiên bản nên hỏi GitHub lấy link mới nhất.
const downloadUrls = {
    deb: 'https://github.com/hoangnhatkhang24062/tikira1n/releases/latest',
    dmg: 'https://github.com/hoangnhatkhang24062/tikira1n/releases/latest/download/tikira1n.dmg',
    iso: 'https://github.com/hoangnhatkhang24062/tikira1n/releases/latest/download/tikira1n.iso'
};

fetch('https://api.github.com/repos/hoangnhatkhang24062/tikira1n/releases/latest')
    .then((response) => response.json())
    .then((release) => {
        const deb = release.assets.find((asset) => asset.name.endsWith('_amd64.deb'));
        if (deb) downloadUrls.deb = deb.browser_download_url;
    })
    .catch(() => {
        // Giữ link tới trang Releases nếu không hỏi được GitHub.
    });

const downloadButtons = document.querySelectorAll('.download-option');
const downloadStatus = document.querySelector('#download-status');
let availableDownloads = 0;

downloadButtons.forEach((button) => {
    if (!downloadUrls[button.dataset.format]) return;
    availableDownloads += 1;
    button.disabled = false;
    button.addEventListener('click', () => {
        const link = document.createElement('a');
        link.href = downloadUrls[button.dataset.format];
        link.download = '';
        document.body.appendChild(link);
        link.click();
        link.remove();
    });
});

if (availableDownloads === downloadButtons.length) {
    downloadStatus.textContent = 'Các tệp đã sẵn sàng tải xuống.';
} else if (availableDownloads > 0) {
    downloadStatus.textContent = 'Một số định dạng chưa có tệp tải xuống.';
}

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
