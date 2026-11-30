const $ = (selector) => document.querySelector(selector);
const api = async (url, options = {}) => {
  const response = await fetch(url, { credentials: "same-origin", ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
};
const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const dateText = value => value ? new Date(value).toLocaleDateString() : "Date not provided";

async function updateNav() {
  try {
    const { user } = await api("/api/auth/me");
    $("#loginLink")?.classList.add("hidden");
    $("#registerLink")?.classList.add("hidden");
    $("#dashboardLink")?.classList.remove("hidden");
    document.querySelectorAll("#adminLink").forEach(el => el.classList.toggle("hidden", user.role !== "admin"));
    if ($("#welcomeTitle")) $("#welcomeTitle").textContent = `Welcome, ${user.name}`;
    if ($("#logoutBtn")) $("#logoutBtn").classList.remove("hidden");
  } catch (_) {
    document.querySelectorAll("#adminLink,#dashboardLink,#logoutBtn").forEach(el => el.classList.add("hidden"));
  }
}
document.addEventListener("DOMContentLoaded", async () => {
  await updateNav();
  $("#logoutBtn")?.addEventListener("click", async () => {
    await api("/api/auth/logout", { method: "POST" });
    location.href = "/";
  });
  if ($("#itemsGrid")) loadItems();
  $("#filterForm")?.addEventListener("submit", e => { e.preventDefault(); loadItems(); });
  $("#loginForm")?.addEventListener("submit", login);
  $("#registerForm")?.addEventListener("submit", register);
  $("#itemForm")?.addEventListener("submit", createItem);
  if ($("#myItems")) loadDashboard();
  if ($("#stats")) loadAdmin();
});

async function loadItems() {
  const form = $("#filterForm");
  const params = form ? new URLSearchParams(new FormData(form)) : new URLSearchParams();
  try {
    const { items, count } = await api(`/api/items?${params}`);
    $("#resultCount").textContent = `${count} result(s)`;
    $("#itemsGrid").innerHTML = items.length ? items.map(item => `
      <article class="item-card">
        <div class="item-photo">${item.imageUrl ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.itemName)}">` : "🎒"}</div>
        <div class="item-content"><span class="pill ${item.listingType}">${escapeHtml(item.listingType)}</span>
        <h3>${escapeHtml(item.itemName)}</h3><p>${escapeHtml(item.description)}</p>
        <div class="item-meta"><span>📍 ${escapeHtml(item.location)}</span><span>${dateText(item.itemDate)}</span></div>
        <div class="item-meta"><span>${escapeHtml(item.category)}</span><span>By ${escapeHtml(item.postedBy?.name || "Campus user")}</span></div>
        <button class="btn" onclick="submitClaim('${item._id}')">Submit a claim</button></div></article>`).join("") : "<p>No matching items. Try changing your filters.</p>";
  } catch (error) { $("#itemsGrid").textContent = error.message; }
}

async function submitClaim(itemId) {
  const message = prompt("Describe how you can identify or prove this item belongs to you:");
  if (!message) return;
  try {
    await api("/api/claims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId, message }) });
    alert("Claim submitted. You can track it from your dashboard.");
  } catch (error) { alert(error.message + (error.message === "Login required" ? " Please login first." : "")); }
}

async function login(e) {
  e.preventDefault();
  const form = e.currentTarget;
  try {
    await api("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    location.href = "/dashboard.html";
  } catch (error) { $("#formMessage").textContent = error.message; }
}
async function register(e) {
  e.preventDefault();
  const form = e.currentTarget;
  try {
    await api("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    location.href = "/dashboard.html";
  } catch (error) { $("#formMessage").textContent = error.message; }
}

async function createItem(e) {
  e.preventDefault();
  const form = e.currentTarget;
  const message = $("#itemMessage");
  try {
    await api("/api/items", { method: "POST", body: new FormData(form) });
    form.reset();
    message.textContent = "Your item report has been submitted.";
    message.className = "message success";
    loadDashboard();
  } catch (error) {
    message.textContent = error.message + (error.message === "Login required" ? " Please login." : "");
    message.className = "message";
  }
}

async function loadDashboard() {
  try {
    const [myItems, received, mine] = await Promise.all([
      api("/api/items/mine"), api("/api/claims/received"), api("/api/claims/mine")
    ]);
    $("#myItems").innerHTML = myItems.items.length ? myItems.items.map(item => `
      <div class="compact-row"><strong>${escapeHtml(item.itemName)} <span class="pill">${escapeHtml(item.status)}</span></strong>
      ${escapeHtml(item.listingType)} · ${escapeHtml(item.location)} · ${dateText(item.itemDate)}
      <button onclick="deleteItem('${item._id}')">Delete</button></div>`).join("") : "<p class='muted'>You have not posted any items.</p>";
    $("#receivedClaims").innerHTML = received.claims.length ? received.claims.map(claim => `
      <div class="compact-row"><strong>${escapeHtml(claim.item?.itemName || "Item")} — ${escapeHtml(claim.status)}</strong>
      From ${escapeHtml(claim.claimant?.name || "User")}: ${escapeHtml(claim.message)}
      ${claim.status === "pending" ? `<button onclick="reviewClaim('${claim._id}','approved')">Approve</button><button onclick="reviewClaim('${claim._id}','rejected')">Reject</button>` : ""}</div>`).join("") : "<p class='muted'>No claims received yet.</p>";
    $("#myClaims").innerHTML = mine.claims.length ? mine.claims.map(claim => `
      <div class="compact-row"><strong>${escapeHtml(claim.item?.itemName || "Removed item")} — ${escapeHtml(claim.status)}</strong>
      ${escapeHtml(claim.message)}</div>`).join("") : "<p class='muted'>You have not submitted any claims.</p>";
  } catch (error) {
    $("#myItems").innerHTML = `<p>${escapeHtml(error.message)}. Please <a href="/login.html">login</a>.</p>`;
  }
}
async function deleteItem(id) {
  if (!confirm("Delete this listing and its claims?")) return;
  try { await api(`/api/items/${id}`, { method: "DELETE" }); loadDashboard(); }
  catch (error) { alert(error.message); }
}
async function reviewClaim(id, status) {
  try { await api(`/api/claims/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); loadDashboard(); }
  catch (error) { alert(error.message); }
}

async function loadAdmin() {
  try {
    const [stats, items, claims] = await Promise.all([api("/api/admin/stats"), api("/api/admin/items"), api("/api/admin/claims")]);
    $("#stats").innerHTML = Object.entries(stats.stats).map(([key, value]) => `<div class="stat"><strong>${value}</strong><span>${escapeHtml(key.replace(/[A-Z]/g, m => " " + m))}</span></div>`).join("");
    $("#adminItems").innerHTML = `<table><thead><tr><th>Item</th><th>Type</th><th>Owner</th><th>Status</th><th>Action</th></tr></thead><tbody>${items.items.map(i => `<tr><td>${escapeHtml(i.itemName)}</td><td>${escapeHtml(i.listingType)}</td><td>${escapeHtml(i.postedBy?.name || "")}</td><td>${escapeHtml(i.status)}</td><td><button class="small-btn" onclick="adminDeleteItem('${i._id}')">Delete</button></td></tr>`).join("")}</tbody></table>`;
    $("#adminClaims").innerHTML = `
  <table>
    <thead>
      <tr>
        <th>Item</th>
        <th>Claimant</th>
        <th>Message</th>
        <th>Status</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      ${claims.claims.map(c => `
        <tr>
          <td>${escapeHtml(c.item?.itemName || "Removed")}</td>
          <td>${escapeHtml(c.claimant?.name || "")}</td>
          <td>${escapeHtml(c.message)}</td>
          <td>${escapeHtml(c.status)}</td>
          <td>
            ${c.status === "pending" ? `
              <button class="small-btn" onclick="adminReviewClaim('${c._id}', 'approved')">Approve</button>
              <button class="small-btn" onclick="adminReviewClaim('${c._id}', 'rejected')">Reject</button>
            ` : ""}
            <button class="small-btn" onclick="adminDeleteClaim('${c._id}')">Delete</button>
          </td>
        </tr>
      `).join("")}
    </tbody>
  </table>
`;
  } catch (error) { $("#stats").textContent = `${error.message}. Login with an administrator account.`; }
}
async function adminDeleteItem(id) {
  if (!confirm("Permanently remove this listing?")) return;
  try { await api(`/api/admin/items/${id}`, { method: "DELETE" }); loadAdmin(); }
  catch (error) { alert(error.message); }
}
async function adminReviewClaim(id, status) {
  const action = status === "approved" ? "approve" : "reject";

  if (!confirm(`Are you sure you want to ${action} this claim?`)) return;

  try {
    await api(`/api/claims/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });

    alert(`Claim ${action}d successfully.`);
    loadAdmin();
  } catch (error) {
    alert(error.message);
  }
}

async function adminDeleteClaim(id) {
  if (!confirm("Are you sure you want to permanently delete this claim?")) return;

  try {
    await api(`/api/claims/${id}`, {
      method: "DELETE"
    });

    alert("Claim deleted successfully.");
    loadAdmin();
  } catch (error) {
    alert(error.message);
  }
} 
async function adminReviewClaim(id, status) {
  const action = status === "approved" ? "approve" : "reject";

  if (!confirm(`Are you sure you want to ${action} this claim?`)) return;

  try {
    await api(`/api/claims/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });

    alert(`Claim ${action}d successfully.`);
    loadAdmin();
  } catch (error) {
    alert(error.message);
  }
}

