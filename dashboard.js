/* =========================================================
   DEFAULT CONFIG & STORAGE (GITHUB-COMMIT DRIVEN)
========================================================= */
const STORAGE_KEYS = {
    posts: "tgp_bagumbayan_posts",
    anniversary: "tgp_bagumbayan_anniversary",
    loggedIn: "tgp_bagumbayan_admin_logged_in"
};

const ADMIN_CREDENTIALS = {
    username: "admin",
    password: "tgp2026"
};

const DEFAULT_POSTS = [
    {
        id: "post-1",
        title: "Community Clean-Up Drive",
        category: "activity",
        description: "Brothers of Bagumbayan Cluster and Palayan Village Chapter united for a barangay clean-up and tree planting activity.",
        image: "group.jpg",
        date: "2026-10-12"
    },
    {
        id: "post-2",
        title: "58th Founding Anniversary Celebration",
        category: "anniversary",
        description: "Celebrating another year of brotherhood, unity, and dedicated service to the community.",
        image: "group.jpg",
        date: "2026-10-04"
    },
    {
        id: "post-3",
        title: "Brotherhood Fellowship Night",
        category: "gallery",
        description: "Captured moments from our chapter fellowship and general assembly.",
        image: "group.jpg",
        date: "2026-11-15"
    }
];

let posts = [];
let uploadedImageDataUrl = "";
let countdownTimer = null;
const sliderTimers = {};

function $(id) {
    return document.getElementById(id);
}

/* =========================================================
   INIT
========================================================= */
document.addEventListener("DOMContentLoaded", async () => {
    injectFallbackModalStyles();
    await loadPosts();
    renderAllSections();
    initAnniversary();
    setDefaultPostDate();
    bindEvents();
    console.log("TGP dashboard.js ready");
});

function injectFallbackModalStyles() {
    if ($("tgp-runtime-styles")) return;
    const style = document.createElement("style");
    style.id = "tgp-runtime-styles";
    style.textContent = `
        .modal, .dashboard, .image-viewer {
            display: none;
            position: fixed;
            inset: 0;
            z-index: 9999;
            background: rgba(0, 0, 0, 0.85);
            align-items: center;
            justify-content: center;
            padding: 16px;
            overflow-y: auto;
        }
        .modal.is-open, .dashboard.is-open, .image-viewer.is-open {
            display: flex;
        }
        .modal-content, .dashboard-box {
            background: #161616;
            color: #ffffff;
            width: 100%;
            max-width: 720px;
            max-height: 90vh;
            overflow-y: auto;
            padding: 24px;
            border-radius: 12px;
            border: 1px solid rgba(212, 175, 55, 0.4);
            position: relative;
        }
        .image-viewer img {
            max-width: 95vw;
            max-height: 90vh;
            border-radius: 10px;
        }
        .empty-message {
            color: #bbbbbb;
            text-align: center;
            padding: 16px;
        }
    `;
    document.head.appendChild(style);
}

function bindEvents() {
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            closeViewer();
            closeLogin();
        }
    });

    const fileInput = $("postImageFile");
    if (fileInput) {
        fileInput.addEventListener("change", previewImage);
    }

    document.addEventListener("click", (e) => {
        const img = e.target.closest(".post-card img");
        if (img) {
            openViewer(img.getAttribute("src") || "", img.getAttribute("alt") || "Gallery image");
            return;
        }

        const editBtn = e.target.closest("[data-action='edit']");
        if (editBtn) {
            editPost(editBtn.dataset.id);
            return;
        }

        const delBtn = e.target.closest("[data-action='delete']");
        if (delBtn) {
            deletePost(delBtn.dataset.id);
        }
    });
}

/* =========================================================
   STORAGE & HELPERS
========================================================= */
async function loadPosts() {
    try {
        const res = await fetch("posts.json?t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length) {
                posts = data;
                savePostsToStorage();
                return;
            }
        }
    } catch {
        // Fallback kung wala pang posts.json o offline
    }

    try {
        const saved = localStorage.getItem(STORAGE_KEYS.posts);
        const parsed = saved ? JSON.parse(saved) : null;
        posts = Array.isArray(parsed) && parsed.length ? parsed : [...DEFAULT_POSTS];
        if (!saved) savePostsToStorage();
    } catch {
        posts = [...DEFAULT_POSTS];
    }
}

function savePostsToStorage() {
    localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(posts));
}

function setDefaultPostDate() {
    const dateInput = $("postDate");
    if (dateInput && !dateInput.value) {
        dateInput.value = new Date().toISOString().split("T")[0];
    }
}

function escapeHTML(str = "") {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function formatDate(dateStr) {
    if (!dateStr) return "";
    const date = new Date(dateStr + "T00:00:00");
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-PH", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

/* =========================================================
   NAV & MODALS
========================================================= */
window.toggleMenu = function toggleMenu() {
    $("navLinks")?.classList.toggle("active");
};

window.closeMenu = function closeMenu() {
    $("navLinks")?.classList.remove("active");
};

window.openViewer = function openViewer(src, alt = "Gallery image") {
    const viewer = $("imageViewer");
    const viewerImg = $("viewerImage");
    if (!viewer || !viewerImg || !src) return;
    viewerImg.src = src;
    viewerImg.alt = alt;
    viewer.classList.add("is-open", "active");
};

window.closeViewer = function closeViewer() {
    const viewer = $("imageViewer");
    const viewerImg = $("viewerImage");
    if (!viewer) return;
    viewer.classList.remove("is-open", "active");
    if (viewerImg) viewerImg.src = "";
};

window.openLogin = function openLogin() {
    if (sessionStorage.getItem(STORAGE_KEYS.loggedIn) === "true") {
        openDashboard();
        return;
    }
    const msg = $("loginMessage");
    if (msg) msg.textContent = "";
    const modal = $("loginModal");
    if (modal) modal.classList.add("is-open", "active");
};

window.closeLogin = function closeLogin() {
    const modal = $("loginModal");
    if (modal) modal.classList.remove("is-open", "active");
};

window.login = function login() {
    const username = $("username")?.value.trim() || "";
    const password = $("password")?.value || "";
    const msg = $("loginMessage");

    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
        sessionStorage.setItem(STORAGE_KEYS.loggedIn, "true");
        if ($("username")) $("username").value = "";
        if ($("password")) $("password").value = "";
        if (msg) msg.textContent = "";
        closeLogin();
        openDashboard();
    } else if (msg) {
        msg.textContent = "Invalid username or password.";
        msg.style.color = "#ff5c5c";
    }
};

function openDashboard() {
    const dashboard = $("dashboard");
    if (dashboard) dashboard.classList.add("is-open", "active");
    const annivInput = $("anniversaryDate");
    if (annivInput) annivInput.value = getSavedAnniversaryDate();
    ensureExportButton();
    renderManagePosts();
    updateStats();
}

window.logout = function logout() {
    sessionStorage.removeItem(STORAGE_KEYS.loggedIn);
    const dashboard = $("dashboard");
    if (dashboard) dashboard.classList.remove("is-open", "active");
    clearForm();
};

function ensureExportButton() {
    const box = document.querySelector(".dashboard-box");
    if (!box || $("exportPostsBtn")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "exportPostsBtn";
    btn.className = "cancel-btn";
    btn.textContent = "EXPORT POSTS.JSON (FOR GITHUB COMMIT)";
    btn.onclick = exportPostsJSON;
    box.appendChild(btn);
}

window.exportPostsJSON = function exportPostsJSON() {
    const cleanPosts = posts.map((post) => ({
        ...post,
        image: post.image && post.image.startsWith("data:") ? "tgp.png" : post.image
    }));
    const blob = new Blob([JSON.stringify(cleanPosts, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "posts.json";
    a.click();
    URL.revokeObjectURL(url);
};

/* =========================================================
   RENDERING & AUTO-SLIDERS
========================================================= */
function renderAllSections() {
    renderCategoryPosts("activity", "activityPosts", "No activities posted yet.");
    renderCategoryPosts("anniversary", "anniversaryPosts", "No anniversary highlights posted yet.");
    renderCategoryPosts("gallery", "galleryPosts", "No gallery photos uploaded yet.");
    initFriendlySliders();
    renderManagePosts();
    updateStats();
}

function renderCategoryPosts(category, containerId, emptyMessage) {
    const container = $(containerId);
    if (!container) return;

    const filtered = posts
        .filter((post) => post.category === category)
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    if (!filtered.length) {
        container.innerHTML = `<p class="empty-message">${escapeHTML(emptyMessage)}</p>`;
        return;
    }

    container.innerHTML = filtered
        .map((post) => {
            const safeTitle = escapeHTML(post.title);
            const safeDesc = escapeHTML(post.description);
            const safeDate = escapeHTML(formatDate(post.date));
            const safeImg = post.image ? escapeHTML(post.image) : "";
            const imgTag = safeImg
                ? `<img src="${safeImg}" alt="${safeTitle}" loading="lazy">`
                : "";

            return `
                <article class="post-card">
                    ${imgTag}
                    <div class="post-content">
                        <span class="post-date">${safeDate}</span>
                        <h3>${safeTitle}</h3>
                        <p>${safeDesc}</p>
                    </div>
                </article>
            `;
        })
        .join("");
}

function initFriendlySliders() {
    const configs = [
        { trackId: "activityPosts", label: "Activities", intervalMs: 4200 },
        { trackId: "anniversaryPosts", label: "Anniversary", intervalMs: 5200 }
    ];

    configs.forEach(({ trackId, label, intervalMs }) => {
        const track = $(trackId);
        if (!track) return;

        if (sliderTimers[trackId]) {
            clearInterval(sliderTimers[trackId]);
            delete sliderTimers[trackId];
        }

        let wrapper = track.parentElement;
        if (!wrapper.classList.contains("slider-wrapper")) {
            wrapper = document.createElement("div");
            wrapper.className = "slider-wrapper";
            track.parentNode.insertBefore(wrapper, track);
            wrapper.appendChild(track);
        }

        let controls = wrapper.querySelector(".slider-controls");
        if (!controls) {
            controls = document.createElement("div");
            controls.className = "slider-controls";
            controls.innerHTML = `
                <button type="button" class="slider-btn prev-btn" aria-label="Previous ${label} slide">← Prev</button>
                <span class="slider-counter" aria-live="polite">1 / 1</span>
                <button type="button" class="slider-btn next-btn" aria-label="Next ${label} slide">Next →</button>
                <button type="button" class="slider-btn pause-btn" aria-pressed="false" aria-label="Pause ${label} auto slide">Pause</button>
            `;
            wrapper.insertBefore(controls, track);
        }

        let dots = wrapper.querySelector(".slider-dots");
        if (!dots) {
            dots = document.createElement("div");
            dots.className = "slider-dots";
            wrapper.appendChild(dots);
        }

        const cards = Array.from(track.querySelectorAll(".post-card"));
        const counter = controls.querySelector(".slider-counter");
        const prevBtn = controls.querySelector(".prev-btn");
        const nextBtn = controls.querySelector(".next-btn");
        const pauseBtn = controls.querySelector(".pause-btn");

        if (cards.length <= 1) {
            controls.style.display = "none";
            dots.innerHTML = "";
            return;
        }

        controls.style.display = "flex";
        dots.innerHTML = cards
            .map((_, i) => `<button type="button" class="slider-dot" aria-label="Go to ${label} slide ${i + 1}"></button>`)
            .join("");

        const dotButtons = Array.from(dots.querySelectorAll(".slider-dot"));
        let isPausedByUser = false;
        let isHovered = false;

        function getActiveIndex() {
            const trackRect = track.getBoundingClientRect();
            const center = trackRect.left + trackRect.width / 2;
            let bestIdx = 0;
            let bestDist = Infinity;

            cards.forEach((card, i) => {
                const rect = card.getBoundingClientRect();
                const dist = Math.abs(center - (rect.left + rect.width / 2));
                if (dist < bestDist) {
                    bestDist = dist;
                    bestIdx = i;
                }
            });
            return bestIdx;
        }

        function goToSlide(index, wrap = true) {
            const target = wrap
                ? (index + cards.length) % cards.length
                : Math.max(0, Math.min(cards.length - 1, index));

            const card = cards[target];
            const targetLeft = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
            track.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
            syncUI(target);
        }

        function syncUI(activeIdx = getActiveIndex()) {
            if (counter) counter.textContent = `${activeIdx + 1} / ${cards.length}`;
            dotButtons.forEach((btn, i) => btn.classList.toggle("active", i === activeIdx));
        }

        function isModalOpen() {
            return Boolean(
                document.querySelector(".modal.is-open, .modal.active, .dashboard.is-open, .dashboard.active, .image-viewer.is-open, .image-viewer.active")
            );
        }

        prevBtn.onclick = () => goToSlide(getActiveIndex() - 1, true);
        nextBtn.onclick = () => goToSlide(getActiveIndex() + 1, true);

        if (pauseBtn) {
            pauseBtn.onclick = () => {
                isPausedByUser = !isPausedByUser;
                pauseBtn.setAttribute("aria-pressed", String(isPausedByUser));
                pauseBtn.textContent = isPausedByUser ? "Play" : "Pause";
            };
        }

        dotButtons.forEach((btn, i) => {
            btn.onclick = () => goToSlide(i, false);
        });

        wrapper.onpointerenter = () => { isHovered = true; };
        wrapper.onpointerleave = () => { isHovered = false; };
        wrapper.onfocusin = () => { isHovered = true; };
        wrapper.onfocusout = (e) => {
            if (!wrapper.contains(e.relatedTarget)) isHovered = false;
        };

        track.onscroll = () => {
            window.requestAnimationFrame(() => syncUI());
        };

        syncUI(0);
        sliderTimers[trackId] = setInterval(() => {
            if (isPausedByUser || isHovered || document.hidden || isModalOpen()) return;
            goToSlide(getActiveIndex() + 1, true);
        }, intervalMs);
    });
}

function updateStats() {
    if ($("totalPosts")) $("totalPosts").textContent = String(posts.length);
    if ($("totalActivities")) {
        $("totalActivities").textContent = String(posts.filter((p) => p.category === "activity").length);
    }
    if ($("totalPhotos")) {
        $("totalPhotos").textContent = String(posts.filter((p) => p.category === "gallery").length);
    }
}

/* =========================================================
   CRUD POSTS
========================================================= */
window.previewImage = function previewImage(event) {
    const file = event.target?.files?.[0];
    const preview = $("imagePreview");
    if (!preview) return;

    if (!file) {
        uploadedImageDataUrl = "";
        preview.innerHTML = "";
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        uploadedImageDataUrl = String(e.target?.result || "");
        preview.innerHTML = `<img src="${uploadedImageDataUrl}" alt="Preview" style="max-width:100%;max-height:200px;border-radius:8px;margin-top:10px;">`;
    };
    reader.readAsDataURL(file);
};

window.savePost = function savePost() {
    const editId = $("editId")?.value || "";
    const title = $("postTitle")?.value.trim() || "";
    const category = $("postCategory")?.value || "activity";
    const description = $("postDescription")?.value.trim() || "";
    const imageUrl = $("postImage")?.value.trim() || "";
    const date = $("postDate")?.value || "";

    if (!title || !description || !date) {
        alert("Please fill in all required fields.");
        return;
    }

    const finalImage = uploadedImageDataUrl || imageUrl;

    if (editId) {
        const index = posts.findIndex((p) => p.id === editId);
        if (index !== -1) {
            posts[index] = {
                ...posts[index],
                title,
                category,
                description,
                image: finalImage || posts[index].image,
                date
            };
        }
    } else {
        posts.unshift({
            id: "post-" + Date.now(),
            title,
            category,
            description,
            image: finalImage || "group.jpg",
            date
        });
    }

    try {
        savePostsToStorage();
    } catch {
        alert("Storage full! I-commit ang image sa repo at ilagay ang filename sa Image URL.");
        return;
    }

    clearForm();
    renderAllSections();
    alert(editId ? "Post updated! I-export ang posts.json at i-commit sa GitHub." : "Post saved! I-export ang posts.json at i-commit sa GitHub.");
};

window.editPost = function editPost(id) {
    const post = posts.find((p) => p.id === id);
    if (!post) return;

    $("editId").value = post.id;
    $("postTitle").value = post.title;
    $("postCategory").value = post.category;
    $("postDescription").value = post.description;
    $("postDate").value = post.date;

    const preview = $("imagePreview");
    const urlInput = $("postImage");

    if (post.image && post.image.startsWith("data:")) {
        uploadedImageDataUrl = post.image;
        urlInput.value = "";
        preview.innerHTML = `<img src="${post.image}" alt="Preview" style="max-width:100%;max-height:200px;border-radius:8px;margin-top:10px;">`;
    } else {
        uploadedImageDataUrl = "";
        urlInput.value = post.image || "";
        preview.innerHTML = post.image
            ? `<img src="${escapeHTML(post.image)}" alt="Preview" style="max-width:100%;max-height:200px;border-radius:8px;margin-top:10px;">`
            : "";
    }

    $("saveButton").textContent = "UPDATE POST";
    $("postForm")?.scrollIntoView({ behavior: "smooth" });
};

window.deletePost = function deletePost(id) {
    if (!confirm("Are you sure you want to delete this post?")) return;
    posts = posts.filter((p) => p.id !== id);
    savePostsToStorage();
    renderAllSections();
};

window.clearForm = function clearForm() {
    if ($("editId")) $("editId").value = "";
    $("postForm")?.reset();
    if ($("imagePreview")) $("imagePreview").innerHTML = "";
    if ($("saveButton")) $("saveButton").textContent = "SAVE POST";
    uploadedImageDataUrl = "";
    setDefaultPostDate();
};

function renderManagePosts() {
    const container = $("managePosts");
    if (!container) return;

    if (!posts.length) {
        container.innerHTML = `<p class="empty-message">No posts available.</p>`;
        return;
    }

    container.innerHTML = posts
        .map((post) => `
            <div class="manage-item">
                <div class="manage-info">
                    <strong>${escapeHTML(post.title)}</strong>
                    <small>${escapeHTML(post.category.toUpperCase())} • ${escapeHTML(formatDate(post.date))}</small>
                </div>
                <div class="manage-actions">
                    <button type="button" data-action="edit" data-id="${escapeHTML(post.id)}">Edit</button>
                    <button type="button" class="delete-btn" data-action="delete" data-id="${escapeHTML(post.id)}">Delete</button>
                </div>
            </div>
        `)
        .join("");
}

/* =========================================================
   ANNIVERSARY COUNTDOWN
========================================================= */
function getSavedAnniversaryDate() {
    const saved = localStorage.getItem(STORAGE_KEYS.anniversary);
    if (saved) return saved;

    const now = new Date();
    let year = now.getFullYear();
    if (now > new Date(year, 9, 4)) year += 1;
    return `${year}-10-04`;
}

function initAnniversary() {
    const savedDate = getSavedAnniversaryDate();
    const annivInput = $("anniversaryDate");
    if (annivInput) annivInput.value = savedDate;
    startCountdown(savedDate);
}

window.saveAnniversary = function saveAnniversary() {
    const annivInput = $("anniversaryDate");
    if (!annivInput?.value) {
        alert("Please select a valid anniversary date.");
        return;
    }
    localStorage.setItem(STORAGE_KEYS.anniversary, annivInput.value);
    startCountdown(annivInput.value);
    alert("Anniversary date saved!");
};

function startCountdown(dateStr) {
    if (countdownTimer) clearInterval(countdownTimer);

    const targetTime = new Date(dateStr + "T00:00:00").getTime();

    function update() {
        const diff = targetTime - Date.now();
        if (diff <= 0) {
            if ($("days")) $("days").textContent = "00";
            if ($("hours")) $("hours").textContent = "00";
            if ($("minutes")) $("minutes").textContent = "00";
            if ($("seconds")) $("seconds").textContent = "00";
            if ($("countdownLabel")) $("countdownLabel").textContent = "Happy Tau Gamma Phi Anniversary!";
            clearInterval(countdownTimer);
            return;
        }

        if ($("days")) $("days").textContent = String(Math.floor(diff / 86400000)).padStart(2, "0");
        if ($("hours")) $("hours").textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, "0");
        if ($("minutes")) $("minutes").textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, "0");
        if ($("seconds")) $("seconds").textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");
        if ($("countdownLabel")) $("countdownLabel").textContent = `Countdown to ${formatDate(dateStr)}`;
    }

    update();
    countdownTimer = setInterval(update, 1000);
}