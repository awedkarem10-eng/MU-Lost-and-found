const OLD_KEY = "items";
const KEY = "reports_v2";
let currentFilter = "all";
let pendingPhoto = null;

// Load reports; convert old saved text reports if needed
function getItems() {
    let list = JSON.parse(localStorage.getItem(KEY));
    if (!list) {
        const old = JSON.parse(localStorage.getItem(OLD_KEY)) || [];
        list = old.map(text => ({ text: text, photo: null }));
        localStorage.setItem(KEY, JSON.stringify(list));
    }
    return list;
}

function saveItems(list) {
    try {
        localStorage.setItem(KEY, JSON.stringify(list));
    } catch (err) {
        alert("Storage is full. Try a smaller photo or delete some reports.");
    }
}

function render() {
    const listEl = document.getElementById("itemsList");
    const query = document.getElementById("searchInput").value.toLowerCase();
    listEl.innerHTML = "";

    getItems().forEach(function (item, index) {
        const type = item.text.split(":")[0].trim().toLowerCase();
        if (currentFilter !== "all" && type !== currentFilter) return;
        if (query && !item.text.toLowerCase().includes(query)) return;

        const li = document.createElement("li");
        li.textContent = item.text;
        if (item.photo) {
            const img = document.createElement("img");
            img.src = item.photo;
            li.appendChild(img);
        }
        li.title = "Click to delete";
        li.addEventListener("click", function () {
            if (confirm("Delete this report?")) {
                const list = getItems();
                list.splice(index, 1);
                saveItems(list);
                render();
            }
        });
        listEl.appendChild(li);
    });
}

// Read the chosen photo and shrink it so storage does not fill up
document.getElementById("itemPhoto").addEventListener("change", function () {
    const file = this.files[0];
    if (!file) {
        pendingPhoto = null;
        document.getElementById("photoStatus").textContent = "";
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
            document.getElementById("photoStatus").textContent = "✓ Photo attached: " + file.name;
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});

// Submit a report
document.getElementById("reportForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const type = document.getElementById("itemType").value;
    const name = document.getElementById("itemName").value;
    const location = document.getElementById("itemLocation").value;
    const desc = document.getElementById("itemDescription").value;
    const text = type + ": " + name + " - " + location + " - " + desc;

    const list = getItems();
    list.push({ text: text, photo: pendingPhoto });
    saveItems(list);

    if (typeof window.saveReport === "function") {
        try {
            Promise.resolve(window.saveReport(text)).catch(console.error);
        } catch (err) {
            console.error(err);
        }
    }

    this.reset();
    pendingPhoto = null;
    document.getElementById("photoStatus").textContent = "";
    render();
    alert("Report submitted for: " + name);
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
document.getElementById("searchInput").addEventListener("input", render);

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

render();