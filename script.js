const $ = id => document.getElementById(id);
const listEl = $("itemsList");
const searchEl = $("searchInput");
const formEl = $("reportForm");
const photoInput = $("itemPhoto");
const photoStatus = $("photoStatus");

let reports = [];
let currentFilter = "all";
let pendingPhoto = null;
let user = null;
let isAdmin = false;

// Create an element with optional text
function make(tag, text) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
}

// Account section (added here if index.html does not have it)
if (!$("account")) {
    const box = make("section");
    box.id = "account";
    box.innerHTML = `
      <h2>Account</h2>
      <input type="email" id="authEmail" placeholder="Email">
      <input type="password" id="authPassword" placeholder="Password (6+ characters)">
      <button type="button" id="signUpBtn">Sign up</button>
      <button type="button" id="logInBtn">Log in</button>
      <button type="button" id="logOutBtn">Log out</button>
      <p id="authStatus"></p>`;
    const reportSection = formEl.closest("section") || formEl;
    reportSection.before(box);
}

async function auth(action) {
    try {
        if (!window.firebaseReady) throw new Error("Still loading, try again.");
        await action();
        $("authPassword").value = "";
    } catch (err) {
        $("authStatus").textContent = err.message;
    }
}
$("signUpBtn").onclick = () => auth(() => window.signUp($("authEmail").value, $("authPassword").value));
$("logInBtn").onclick = () => auth(() => window.logIn($("authEmail").value, $("authPassword").value));
$("logOutBtn").onclick = () => auth(() => window.logOut());

function showUser() {
    $("authStatus").textContent = user
        ? "Logged in: " + user.email + (isAdmin ? " (Admin)" : "")
        : "Log in to report or claim an item.";
    ["authEmail", "authPassword", "signUpBtn", "logInBtn"].forEach(id => $(id).hidden = !!user);
    $("logOutBtn").hidden = !user;
}

function typeOf(r) {
    return (r.type || (r.text || "").split(":")[0]).trim().toLowerCase();
}

function textOf(r) {
    return r.text || (r.type + ": " + r.name + " - " + r.location + " - " + r.desc);
}

// Item details window
const dialog = make("dialog");
dialog.id = "details";
document.body.appendChild(dialog);

async function openDetails(r) {
    if (!user) return alert("Please log in to see the details.");
    dialog.innerHTML = "";
    dialog.append(
        make("h2", r.name || textOf(r)),
        make("p", "Type: " + typeOf(r)),
        make("p", "Location: " + (r.location || "-")),
        make("p", "Description: " + (r.desc || "-"))
    );
    if (r.photo) {
        const img = make("img");
        img.src = r.photo;
        img.alt = r.name || "Item photo";
        dialog.appendChild(img);
    }
    const area = make("div");
    const close = make("button", "Close");
    close.onclick = () => dialog.close();
    dialog.append(area, close);
    dialog.showModal();

    if (!user) {
        area.appendChild(make("p", "Log in to claim this item."));
        return;
    }
    const mine = r.uid === user.uid;

    if (!mine) {
        const proof = make("textarea");
        proof.placeholder = "Describe something only the owner or finder knows";
        proof.maxLength = 500;
        const send = make("button", "Send private claim");
        send.onclick = async () => {
            if (!proof.value.trim()) return alert("Write your proof first.");
            send.disabled = true;
            try {
                await window.saveClaim(r, proof.value.trim());
                alert("Claim sent. Your email is visible to the person who posted it and the admin.");
                dialog.close();
            } catch (err) {
                send.disabled = false;
                alert("Could not send: " + err.message);
            }
        };
        area.append(proof, send);
    }

    try {
        const claims = await window.loadClaims(r, isAdmin);
        if (claims.length) area.appendChild(make("h3", "Claims"));
        claims.forEach(c => area.appendChild(make("p", c.claimantEmail + ": " + c.proof)));
        if (mine && !claims.length) area.appendChild(make("p", "No claims yet."));
    } catch (err) {
        console.error(err);
    }

    if (isAdmin) {
        const del = make("button", "Delete report (Admin)");
        del.onclick = async () => {
            if (!confirm("Delete this report?")) return;
            try {
                await window.deleteReport(r.id);
                dialog.close();
                loadAndRender();
            } catch (err) {
                alert("Could not delete: " + err.message);
            }
        };
        area.appendChild(del);
    }
}

function render() {
    const query = searchEl.value.toLowerCase();
    listEl.innerHTML = "";
    reports.forEach(function (r) {
        const text = textOf(r);
        if (currentFilter !== "all" && typeOf(r) !== currentFilter) return;
        if (query && !text.toLowerCase().includes(query)) return;

        const li = make("li");
        li.appendChild(make("span", r.name ? r.type + ": " + r.name : text));
        if (r.photo) {
            const img = make("img");
            img.src = r.photo;
            li.appendChild(img);
        }
        li.appendChild(make("button", "View details"));
        li.onclick = () => openDetails(r);
        listEl.appendChild(li);
    });
}

async function loadAndRender() {
    try {
        reports = await window.loadReports();
        render();
    } catch (err) {
        console.error(err);
        listEl.innerHTML = "<p>Could not load reports.</p>";
    }
}

// Photo: shrink it so the document stays small
photoInput.addEventListener("change", function () {
    const file = this.files[0];
    pendingPhoto = null;
    photoStatus.textContent = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
        const img = new Image();
        img.onload = function () {
            const scale = Math.min(1, 600 / Math.max(img.width, img.height));
            const canvas = make("canvas");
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
    if (!user) return alert("Please log in first.");

    const type = $("itemType").value;
    const name = $("itemName").value;
    const location = $("itemLocation").value;
    const desc = $("itemDescription").value;
    try {
        await window.saveReport({
            type, name, location, desc,
            text: type + ": " + name + " - " + location + " - " + desc,
            photo: pendingPhoto
        });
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
searchEl.addEventListener("input", render);

// Dark / light mode
const root = document.documentElement;
const themeToggle = $("themeToggle");
function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem("theme", theme);
}
applyTheme(localStorage.getItem("theme") || "light");
themeToggle.addEventListener("click", function () {
    applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

// Start once Firebase is ready
function start() {
    loadAndRender();
    window.watchUser(async function (current) {
        user = current;
        isAdmin = false;
        if (user) isAdmin = await window.checkAdmin(user.uid).catch(() => false);
        if (dialog.open) dialog.close();
        showUser();
    });
}
showUser();
if (window.firebaseReady) start();
else window.addEventListener("firebase-ready", start);