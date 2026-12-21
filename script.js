const listEl = document.getElementById("itemsList");
const searchEl = document.getElementById("searchInput");
const formEl = document.getElementById("reportForm");
const photoInput = document.getElementById("itemPhoto");
const photoStatus = document.getElementById("photoStatus");

let reports = [];
let currentFilter = "all";
let pendingPhoto = null;

function typeOf(r) {
    if (r.type) return r.type.toLowerCase();
    return (r.text || "").split(":")[0].trim().toLowerCase();
}

function textOf(r) {
    return r.text || (r.type + ": " + r.name + " - " + r.location + " - " + r.desc);
}

function render() {
    const query = searchEl.value.toLowerCase();
    listEl.innerHTML = "";

    reports.forEach(function (r) {
        const text = textOf(r);
        if (currentFilter !== "all" && typeOf(r) !== currentFilter) return;
        if (query && !text.toLowerCase().includes(query)) return;

        const li = document.createElement("li");
        const span = document.createElement("span");
        span.textContent = text;
        li.appendChild(span);

        if (r.photo) {
            const img = document.createElement("img");
            img.src = r.photo;
            li.appendChild(img);
        }

        li.title = "Click to delete";
        li.addEventListener("click", async function () {
            if (!confirm("Delete this report?")) return;
            try {
                await window.deleteReport(r.id);
                reports = reports.filter(x => x.id !== r.id);
                render();
            } catch (err) {
                alert("Could not delete: " + err.message);
            }
        });

        listEl.appendChild(li);
    });
}

async function loadAndRender() {
    try {
        reports = await window.loadReports();
        render();
    } catch (err) {
        console.error(err);
        listEl.innerHTML = "";
        const p = document.createElement("p");
        p.textContent = "Could not load reports. Check Firestore rules (see console).";
        listEl.appendChild(p);
    }
}

// Photo: shrink it so the document stays small
photoInput.addEventListener("change", function () {
    const file = this.files[0];
    if (!file) {
        pendingPhoto = null;
        photoStatus.textContent = "";
        return;
    }
    const reader = new FileReader();
    reader.onload = function () {
        const img = new Image();
        img.onload = function () {
            const scale = Math.min(1, 600 / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            pendingPhoto = canvas.toDataURL("image/jpeg", 0.7);
            photoStatus.textContent = "✓ Photo attached: " + file.name;
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});

// Submit a report
formEl.addEventListener("submit", async function (event) {
    event.preventDefault();

    const type = document.getElementById("itemType").value;
    const name = document.getElementById("itemName").value;
    const location = document.getElementById("itemLocation").value;
    const desc = document.getElementById("itemDescription").value;

    const report = {
        type: type,
        name: name,
        location: location,
        desc: desc,
        text: type + ": " + name + " - " + location + " - " + desc,
        photo: pendingPhoto || null
    };

    try {
        await window.saveReport(report);
        formEl.reset();
        pendingPhoto = null;
        photoStatus.textContent = "";
        await loadAndRender();
        alert("Report submitted for: " + name);
    } catch (err) {
        console.error(err);
        alert("Could not save the report: " + err.message);
    }
});

// Filter buttons
document.querySelectorAll(".filter-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentFilter = btn.dataset.filter;
        render();
    });
});

// Search
searchEl.addEventListener("input", render);

// Dark / light mode
const root = document.documentElement;
const themeToggle = document.getElementById("themeToggle");
function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem("theme", theme);
}
applyTheme(localStorage.getItem("theme") || "light");
themeToggle.addEventListener("click", function () {
    applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

// Load reports once Firebase is ready
if (window.firebaseReady) {
    loadAndRender();
} else {
    window.addEventListener("firebase-ready", loadAndRender);
}