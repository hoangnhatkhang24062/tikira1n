// dmg và iso có tên cố định; deb đổi theo phiên bản nên hỏi GitHub lấy link mới nhất.
const downloadUrls = {
    deb: 'https://github.com/hoangnhatkhang24062/tikira1n/releases/latest',
    dmg: 'https://github.com/hoangnhatkhang24062/tikira1n/releases/latest/download/tikira1n.dmg',
    iso: 'https://github.com/hoangnhatkhang24062/tikira1n/releases/latest/download/tikira1n.iso'
};

const scrollProgress = document.querySelector('#scroll-progress');
const backToTop = document.querySelector('.back-to-top');
let scrollUpdatePending = false;

function updateScrollUI() {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? Math.min(100, Math.round((window.scrollY / scrollableHeight) * 100)) : 0;
    scrollProgress.querySelector('span').style.transform = `scaleX(${progress / 100})`;
    scrollProgress.setAttribute('aria-valuenow', String(progress));
    const showButton = window.scrollY > 420;
    backToTop.classList.toggle('is-visible', showButton);
    backToTop.setAttribute('aria-hidden', String(!showButton));
    backToTop.tabIndex = showButton ? 0 : -1;
}

window.addEventListener('scroll', () => {
    if (scrollUpdatePending) return;
    scrollUpdatePending = true;
    window.requestAnimationFrame(() => {
        updateScrollUI();
        scrollUpdatePending = false;
    });
}, { passive: true });
window.addEventListener('resize', updateScrollUI, { passive: true });
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
updateScrollUI();

const snowfall = document.createElement('div');
snowfall.className = 'snowfall';
snowfall.setAttribute('aria-hidden', 'true');
for (let i = 0; i < 32; i += 1) {
    const flake = document.createElement('span');
    flake.textContent = '❄';
    flake.style.setProperty('--left', `${Math.random() * 100}%`);
    flake.style.setProperty('--size', `${8 + Math.random() * 10}px`);
    flake.style.setProperty('--duration', `${10 + Math.random() * 12}s`);
    flake.style.setProperty('--delay', `${-Math.random() * 20}s`);
    flake.style.setProperty('--drift', `${-35 + Math.random() * 70}px`);
    snowfall.appendChild(flake);
}
document.body.appendChild(snowfall);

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

const revealTargets = document.querySelectorAll('.hero-content, .visual, .downloads, .guide, .details, footer');
if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    revealTargets.forEach((element) => {
        element.classList.add('reveal');
        revealObserver.observe(element);
    });
} else {
    revealTargets.forEach((element) => element.classList.add('is-visible'));
}

const musicToggle = document.querySelector('.music-toggle');
const volumeControl = document.querySelector('.volume-control');
const backgroundMusic = new Audio('https://raw.githubusercontent.com/tikira1n/tikira1n.github.io/main/YTSave.to_YouTube_Media_OQSywYBsQv8_Tr%E1%BA%A3-Cho-Anh-Nguy%E1%BB%85n-Th%E1%BA%A1c-B%E1%BA%A3o-Ng%E1%BB%8Dc-Qkhanh-Remix-Lyrics-Speed-Up-Arisu-Blue-Archive_009_128k%20%281%29.mp3');
backgroundMusic.loop = true;
backgroundMusic.volume = Number(volumeControl.value) / 100;
volumeControl.addEventListener('input', () => {
    backgroundMusic.volume = Number(volumeControl.value) / 100;
    volumeControl.setAttribute('aria-valuetext', `${volumeControl.value}%`);
});

musicToggle.addEventListener('click', async () => {
    const playing = musicToggle.getAttribute('aria-pressed') !== 'true';

    if (playing) {
        try {
            await backgroundMusic.play();
            musicToggle.setAttribute('aria-pressed', 'true');
            musicToggle.setAttribute('aria-label', 'Tắt nhạc nền');
        } catch {
            musicToggle.setAttribute('aria-pressed', 'false');
            musicToggle.setAttribute('aria-label', 'Không thể phát nhạc — kiểm tra quyền chia sẻ Google Drive');
        }
    } else {
        backgroundMusic.pause();
        musicToggle.setAttribute('aria-pressed', 'false');
        musicToggle.setAttribute('aria-label', 'Bật nhạc nền');
    }
});

backgroundMusic.addEventListener('ended', () => {
    musicToggle.setAttribute('aria-pressed', 'false');
    musicToggle.setAttribute('aria-label', 'Bật nhạc nền');
});
backgroundMusic.addEventListener('error', () => {
    musicToggle.setAttribute('aria-pressed', 'false');
    musicToggle.setAttribute('aria-label', 'Không thể tải nhạc — kiểm tra quyền chia sẻ Google Drive');
});

musicToggle.setAttribute('title', 'Phát/tạm dừng nhạc nền');

// Thử tự phát; nếu trình duyệt chặn, phát ngay ở lần tương tác đầu tiên.
const startMusicAfterInteraction = () => {
    backgroundMusic.play().then(() => {
        musicToggle.setAttribute('aria-pressed', 'true');
        musicToggle.setAttribute('aria-label', currentLanguage === 'en' ? 'Turn music off' : 'Tắt nhạc nền');
        document.removeEventListener('pointerdown', startMusicAfterInteraction);
        document.removeEventListener('keydown', startMusicAfterInteraction);
    }).catch(() => {
        musicToggle.setAttribute('aria-pressed', 'false');
    });
};

backgroundMusic.play().then(() => {
    musicToggle.setAttribute('aria-pressed', 'true');
    musicToggle.setAttribute('aria-label', currentLanguage === 'en' ? 'Turn music off' : 'Tắt nhạc nền');
}).catch(() => {
    musicToggle.setAttribute('aria-pressed', 'false');
    document.addEventListener('pointerdown', startMusicAfterInteraction);
    document.addEventListener('keydown', startMusicAfterInteraction);
});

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

const languageToggle = document.querySelector('.language-toggle');
const translations = {
    en: {
        navDownloads: 'Downloads', navFeatures: 'Features', navDetails: 'Information', githubLink: 'GitHub <span aria-hidden="true">↗</span>',
        eyebrow: 'POWERED BY PALERA1N <span class="eyebrow-divider">/</span> macOS & LINUX',
        heroTitle: 'Jailbreak.<br><span>Made simpler.</span>',
        heroIntro: 'Meet <strong>tikira1n</strong> — a simple, easy-to-use graphical jailbreak tool for A8–A11 chip devices.',
        heroDownload: 'Choose a download', heroSource: 'View source',
        downloadNote: 'Choose a format below <span aria-hidden="true">·</span> USB cable required',
        windowSubtitle: 'Jailbreak, made simple.', windowButton: 'macOS · Linux · ISO',
        floatingTag: 'USER-FRIENDLY<br><strong>Interface</strong>',
        downloadsLabel: 'RELEASES & DOWNLOADS', downloadsTitle: 'Choose your version.',
        downloadsDescription: 'Download the installer directly in the format that works for you.',
        releaseBadge: 'RELEASE', debFile: '.deb file', dmgFile: '.dmg file', isoLabel: 'Disk image', isoFile: '.iso file',
        downloadStatus: 'Downloads are ready.', detailsLabel: 'SUPPORT INFORMATION',
        detailsTitle: 'Before you get started.',
        detailsIntro: 'Jailbreaking uses software vulnerabilities to allow code execution and change some operating-system restrictions. It is different from carrier unlocking: a jailbreak does not unlock your SIM or guarantee compatibility with every carrier. tikira1n provides a graphical interface based on palera1n for macOS and Linux.',
        typesIntro: 'Jailbreak types differ in how the device behaves after restarting:',
        typeTethered: '<strong>Tethered:</strong> a computer is required for every boot; without it, the device may not start normally.',
        typeSemiTethered: '<strong>Semi-tethered:</strong> the device can boot without a computer but returns to a non-jailbroken state; connect to a computer to jailbreak again. palera1n belongs to this category.',
        typeUntethered: '<strong>Untethered:</strong> the jailbreak remains active after restarting without rerunning the tool.',
        typeSemiUntethered: '<strong>Semi-untethered:</strong> restarting removes the jailbreak state; an on-device app can reactivate it, though the app may need to be re-signed periodically.',
        compatibility: 'Supported tools and firmware versions change over time. The same iOS/iPadOS version may behave differently depending on the model, chip, and tool version. The compatibility information on The Apple Wiki is a reference, not a substitute for palera1n’s official release instructions.',
        detailsNote: 'Jailbreaking may affect device security, stability, and ability to update. Back up your data, verify your exact model and OS version, download only from trusted sources, and follow the appropriate instructions. <a href="https://theapplewiki.com/wiki/Jailbreak" target="_blank" rel="noopener noreferrer">Learn more about jailbreak types and support status on The Apple Wiki ↗</a>',
        sourceCredit: '<strong>Source:</strong> <a href="https://theapplewiki.com/wiki/Jailbreak" target="_blank" rel="noopener noreferrer">The Apple Wiki — Jailbreak</a>. Compatibility can vary by device, firmware, and tool version.',
        platformLabel: 'PLATFORM', deviceLabel: 'DEVICE', deviceValue: 'A8–A11 chip',
        connectionLabel: 'CONNECTION', connectionValue: 'USB cable',
        footerProject: 'tikira1n <span class="footer-dot">●</span> Powered by palera1n',
        footerLink: 'Built on GitHub ↗', description: 'tikira1n — a graphical jailbreak tool for A8–A11 chip devices.',
                        ariaDetails: 'Main navigation', musicOn: 'Turn music off', musicOff: 'Turn music on',
        volume: 'Music volume', themeLight: 'Switch to light theme', themeDark: 'Switch to dark theme',
        backToTop: 'Back to top', scrollProgress: 'Page scroll progress',

        guideLabel: 'GET STARTED SAFELY', guideTitle: 'Prepare for your journey.',
        guideIntro: 'A little preparation helps you understand your device, reduce risks, and choose the right documentation.',
        guideCard1Title: 'Check your device',
        guideCard1Text: 'Confirm the exact model, chip, and iOS/iPadOS version. Compatibility can vary between devices in the same generation.',
        guideCard2Title: 'Back up and prepare',
        guideCard2Text: 'Back up important data before starting, prepare a reliable USB cable, and have a Mac or Linux computer available.',
        guideCard3Title: 'Read the official guide',
        guideCard3Text: 'Check the latest palera1n compatibility information and release instructions. Stop if support for your device or version is not confirmed.',
        guideFootnote: 'Jailbreaking carries risks and may affect data, security, or updates. Continue only if you understand the steps and accept the risks.',
        featuresLabel: 'HIGHLIGHTS', featuresTitle: 'More control, on your terms.',
        featuresIntro: 'Available options depend on your device, jailbreak configuration, and tool version.',
        featureShellTitle: 'Tools for advanced users',
        featureShellText: 'Some configurations may provide shell access and command-line utilities. Enable and use them according to official guidance, since network services can increase security risks.',
        featurePackagesTitle: 'Package manager options',
        featurePackagesText: 'Sileo and Zebra are popular package managers in the jailbreak ecosystem; availability depends on the configuration and release.',
        featureCustomizeTitle: 'Device customization',
        featureCustomizeText: 'Compatible packages and utilities can expand customization options. Install only from trusted sources and check compatibility first.',
        featureModesTitle: 'Environment modes',
        featureModesText: 'Rootless and rootful options can vary by device and version. Follow palera1n documentation rather than changing the configuration yourself.',
        featureOpenTitle: 'Open source',
        featureOpenText: 'palera1n is an open-source project. Explore its source code and release information on the project’s official GitHub repository.',
        featureUpdatesTitle: 'Keep up with updates',
        featureUpdatesText: 'Compatibility changes over time. Check the latest palera1n release notes before getting started or updating your device.',
        featuresNote: 'Features are not guaranteed on every device. tikira1n is a graphical interface to assist with the process; check palera1n’s official documentation and support information.',
        downloadPartial: 'Some formats are not available yet.'
    },
    vi: {
        navDownloads: 'Tải xuống', navFeatures: 'Tính năng', navDetails: 'Thông tin', githubLink: 'GitHub <span aria-hidden="true">↗</span>',
        eyebrow: 'DỰA TRÊN PALERA1N <span class="eyebrow-divider">/</span> macOS & LINUX',
        heroTitle: 'Jailbreak.<br><span>Đơn giản hơn.</span>',
        heroIntro: 'Gặp gỡ <strong>tikira1n</strong> — công cụ jailbreak với giao diện đồ họa đơn giản, dễ sử dụng dành cho thiết bị chip A8 – A11.',
        heroDownload: 'Chọn bản tải xuống', heroSource: 'Xem mã nguồn',
        downloadNote: 'Chọn định dạng phù hợp bên dưới <span aria-hidden="true">·</span> Yêu cầu cáp USB',
        windowSubtitle: 'Jailbreak, made simple.', windowButton: 'macOS · Linux · ISO',
        floatingTag: 'GIAO DIỆN<br><strong>Thân thiện</strong>',
        downloadsLabel: 'CẬP NHẬT & TẢI XUỐNG', downloadsTitle: 'Chọn phiên bản của bạn.',
        downloadsDescription: 'Tải trực tiếp tệp cài đặt theo định dạng phù hợp với bạn.', releaseBadge: 'BẢN PHÁT HÀNH',
        debFile: 'Tệp .deb', dmgFile: 'Tệp .dmg', isoLabel: 'Ảnh đĩa', isoFile: 'Tệp .iso',
        downloadStatus: 'Các tệp đã sẵn sàng tải xuống.', detailsLabel: 'THÔNG TIN HỖ TRỢ',
        detailsTitle: 'Chuẩn bị trước khi bắt đầu.',
        detailsIntro: 'Jailbreak là quá trình khai thác lỗ hổng để cho phép chạy mã và thay đổi một số giới hạn phần mềm của hệ điều hành. Việc này khác với mở khóa mạng (unlock): jailbreak không tự mở khóa SIM hay bảo đảm thiết bị dùng được với mọi nhà mạng. tikira1n cung cấp giao diện đồ họa dựa trên palera1n để hỗ trợ thao tác trên macOS hoặc Linux.',
        typesIntro: 'Các kiểu jailbreak khác nhau ở cách thiết bị hoạt động sau khi khởi động lại:',
        typeTethered: '<strong>Tethered:</strong> cần máy tính hỗ trợ mỗi lần khởi động; nếu không, thiết bị có thể không khởi động bình thường.',
        typeSemiTethered: '<strong>Semi-tethered:</strong> thiết bị vẫn khởi động được khi không có máy tính nhưng trở về trạng thái chưa jailbreak; cần kết nối máy tính để jailbreak lại. palera1n thuộc nhóm này.',
        typeUntethered: '<strong>Untethered:</strong> trạng thái jailbreak vẫn được duy trì sau khi khởi động lại mà không cần chạy lại công cụ.',
        typeSemiUntethered: '<strong>Semi-untethered:</strong> khởi động lại sẽ mất trạng thái jailbreak; có thể chạy lại ứng dụng trên thiết bị để kích hoạt lại, nhưng ứng dụng có thể cần được ký lại định kỳ.',
        compatibility: 'Danh sách công cụ và phiên bản firmware được hỗ trợ thay đổi theo thời gian. Cùng một phiên bản iOS/iPadOS có thể cho kết quả khác nhau tùy model, chip và phiên bản công cụ; bảng tương thích trên The Apple Wiki là tài liệu tham khảo, không thay thế hướng dẫn phát hành chính thức của palera1n.',
        detailsNote: 'Jailbreak có thể ảnh hưởng đến bảo mật, độ ổn định và khả năng cập nhật của thiết bị. Hãy sao lưu dữ liệu, kiểm tra chính xác model cùng phiên bản hệ điều hành, chỉ tải từ nguồn đáng tin cậy và làm theo hướng dẫn phù hợp. <a href="https://theapplewiki.com/wiki/Jailbreak" target="_blank" rel="noopener noreferrer">Đọc thêm về các kiểu jailbreak và tình trạng hỗ trợ trên The Apple Wiki ↗</a>',
        sourceCredit: '<strong>Nguồn tham khảo:</strong> <a href="https://theapplewiki.com/wiki/Jailbreak" target="_blank" rel="noopener noreferrer">The Apple Wiki — Jailbreak</a>. Thông tin tương thích có thể thay đổi theo thiết bị, firmware và phiên bản công cụ.',
        platformLabel: 'NỀN TẢNG', deviceLabel: 'THIẾT BỊ', deviceValue: 'Chip A8 – A11', connectionLabel: 'KẾT NỐI', connectionValue: 'Cáp USB',
        footerProject: 'tikira1n <span class="footer-dot">●</span> Dựa trên palera1n', footerLink: 'Được xây dựng trên GitHub ↗',
        description: 'tikira1n — công cụ jailbreak giao diện đồ họa dành cho thiết bị chip A8–A11.',
        ariaDetails: 'Điều hướng chính', musicOn: 'Tắt nhạc nền', musicOff: 'Bật nhạc nền',
        volume: 'Âm lượng nhạc',
        themeLight: 'Chuyển giao diện sáng', themeDark: 'Chuyển giao diện tối',
        backToTop: 'Lên đầu trang', scrollProgress: 'Tiến độ cuộn trang',
        guideLabel: 'BẮT ĐẦU AN TOÀN', guideTitle: 'Chuẩn bị cho hành trình của bạn.',
        guideIntro: 'Một chút chuẩn bị giúp bạn hiểu rõ thiết bị, hạn chế rủi ro và chọn đúng tài liệu hướng dẫn.',
        guideCard1Title: 'Kiểm tra thiết bị',
        guideCard1Text: 'Xác nhận chính xác model, chip và phiên bản iOS/iPadOS. Khả năng tương thích có thể khác nhau giữa các thiết bị cùng thế hệ.',
        guideCard2Title: 'Sao lưu và chuẩn bị',
        guideCard2Text: 'Sao lưu dữ liệu quan trọng trước khi bắt đầu, chuẩn bị cáp USB ổn định và máy Mac hoặc Linux có thể sử dụng.',
        guideCard3Title: 'Đọc hướng dẫn chính thức',
        guideCard3Text: 'Đối chiếu thông tin tương thích và hướng dẫn phát hành palera1n mới nhất. Dừng lại nếu thiết bị hoặc phiên bản của bạn không được xác nhận hỗ trợ.',
        guideFootnote: 'Jailbreak có rủi ro và có thể ảnh hưởng đến dữ liệu, bảo mật hoặc khả năng cập nhật. Chỉ tiếp tục khi bạn hiểu rõ các bước và chấp nhận rủi ro.',
        featuresLabel: 'ĐIỂM NỔI BẬT', featuresTitle: 'Thêm quyền kiểm soát, theo cách của bạn.',
        featuresIntro: 'Các lựa chọn thực tế phụ thuộc vào thiết bị, cấu hình jailbreak và phiên bản công cụ.',
        featureShellTitle: 'Công cụ dành cho người dùng nâng cao',
        featureShellText: 'Một số cấu hình có thể cung cấp quyền truy cập shell và tiện ích dòng lệnh. Hãy bật và sử dụng chúng theo hướng dẫn chính thức, vì dịch vụ mạng có thể làm tăng rủi ro bảo mật.',
        featurePackagesTitle: 'Tùy chọn quản lý gói',
        featurePackagesText: 'Sileo và Zebra là các trình quản lý gói phổ biến trong hệ sinh thái jailbreak; khả năng cài đặt tùy thuộc vào cấu hình và bản phát hành.',
        featureCustomizeTitle: 'Tùy biến thiết bị',
        featureCustomizeText: 'Các gói và tiện ích tương thích có thể mở rộng lựa chọn tùy biến. Chỉ cài từ nguồn đáng tin cậy và kiểm tra khả năng tương thích trước.',
        featureModesTitle: 'Các chế độ môi trường',
        featureModesText: 'Rootless hoặc rootful là những lựa chọn có thể khác nhau theo thiết bị và phiên bản. Hãy làm theo tài liệu của palera1n thay vì tự đổi cấu hình.',
        featureOpenTitle: 'Mã nguồn mở',
        featureOpenText: 'palera1n là dự án mã nguồn mở. Bạn có thể xem mã nguồn và thông tin phát hành trên kho GitHub chính thức của dự án.',
        featureUpdatesTitle: 'Theo dõi cập nhật',
        featureUpdatesText: 'Khả năng tương thích thay đổi theo thời gian. Kiểm tra ghi chú phát hành mới nhất của palera1n trước khi bắt đầu hoặc cập nhật thiết bị.',
        featuresNote: 'Các tính năng không được bảo đảm cho mọi thiết bị. tikira1n là giao diện hỗ trợ thao tác; hãy kiểm tra tài liệu và thông tin hỗ trợ chính thức của palera1n.',
        downloadPartial: 'Một số định dạng chưa có tệp tải xuống.'
    }
};

let currentLanguage = 'vi';
function updateLanguage(language) {
    currentLanguage = language;
    const words = translations[language];
    document.documentElement.lang = language;
    document.querySelectorAll('[data-i18n]').forEach((element) => {
        const translation = words[element.dataset.i18n];
        if (translation !== undefined) element.textContent = translation;
    });
    document.querySelectorAll('[data-i18n-html]').forEach((element) => {
        const translation = words[element.dataset.i18nHtml];
        if (translation !== undefined) element.innerHTML = translation;
    });
    document.querySelector('#page-description').setAttribute('content', words.description);
    document.querySelector('.site-nav').setAttribute('aria-label', words.ariaDetails);
    languageToggle.textContent = language === 'vi' ? 'EN' : 'VI';
    languageToggle.setAttribute('aria-label', language === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt');
    volumeControl.setAttribute('aria-label', words.volume);
    volumeControl.setAttribute('title', words.volume);
    musicToggle.setAttribute('aria-label', musicToggle.getAttribute('aria-pressed') === 'true' ? words.musicOn : words.musicOff);
    themeToggle.setAttribute('aria-label', document.body.classList.contains('light') ? words.themeDark : words.themeLight);
    backToTop.setAttribute('aria-label', words.backToTop);
    backToTop.setAttribute('title', words.backToTop);
    scrollProgress.setAttribute('aria-label', words.scrollProgress);
    const available = [...downloadButtons].filter((button) => !button.disabled).length;
    if (available > 0 && available < downloadButtons.length) {
        document.querySelector('#download-status').textContent = words.downloadPartial;
    }
}
languageToggle.addEventListener('click', () => updateLanguage(currentLanguage === 'vi' ? 'en' : 'vi'));
updateLanguage('vi');