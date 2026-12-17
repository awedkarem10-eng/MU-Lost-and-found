const reportForm = document.getElementById("reportForm");

reportForm.addEventListener("submit", function (event) {
    event.preventDefault();
 const itemName = document.getElementById("itemName").value;
 const newItem = document.createElement("li");
    const itemType = document.getElementById("itemType").value;
    const itemLocation = document.getElementById("itemLocation").value;
    newItem.textContent = itemType + ": " + itemName + " - " + itemLocation+ " - " + document.getElementById("itemDescription").value;
    document.getElementById("itemsList").appendChild(newItem);
    const savedItems = JSON.parse(localStorage.getItem("items")) || [];
    savedItems.push(newItem.textContent);
    localStorage.setItem("items", JSON.stringify(savedItems));
    window.saveReport(newItem.textContent).catch(console.error);
    alert("Report submitted for: " + itemName);
    reportForm.reset();
});
const storedItems = JSON.parse(localStorage.getItem("items")) || [];

storedItems.forEach(function (text) {
    const li = document.createElement("li");
    li.textContent = text;
    document.getElementById("itemsList").appendChild(li);
});
const searchInput = document.getElementById("searchInput");

searchInput.addEventListener("input", function () {
    const searchText = searchInput.value.toLowerCase();
    document.querySelectorAll("#itemsList li").forEach(function (li) {
        const found = li.textContent.toLowerCase().includes(searchText);
        li.style.display = found ? "" : "none";
    });
});
function showType(type) {document.getElementById("itemsList").addEventListener("click", function (event) {
    if (event.target.tagName === "LI" && confirm("Delete this report?")) {
        const index = Array.from(this.children).indexOf(event.target);
        const items = JSON.parse(localStorage.getItem("items")) || [];
        items.splice(index, 1);
        localStorage.setItem("items", JSON.stringify(items));
        event.target.remove();
    }
});
    document.querySelectorAll("#itemsList li").forEach(function (li) {
        li.style.display = li.textContent.startsWith(type) ? "" : "none";
    });
}