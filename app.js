const $ = (s) => document.querySelector(s);
const visitorId = (() => {
  let id = localStorage.getItem("ccx-visitor");
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()); localStorage.setItem("ccx-visitor", id); }
  return id;
})();
let wishes = [];
let ornaments = [];

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function showStatus(message, error = false) {
  $("#wishStatus").textContent = message;
  $("#wishStatus").style.color = error ? "#ffb8b8" : "var(--gold)";
}
function renderWishes() {
  const root = $("#wishes");
  if (!wishes.length) {
    root.innerHTML = '<div class="empty">🎁 Những điều ước đầu tiên đang chờ bạn viết nên.</div>';
    return;
  }
  root.innerHTML = wishes.map(w => `
    <article class="wish">
      ${esc(w.text)}
      <small>— ${esc(w.name)} · ${new Date(w.createdAt).toLocaleDateString("vi-VN")}</small>
      <button class="react" data-id="${esc(w.id)}" data-r="heart">❤️ ${w.heart}</button>
      <button class="react" data-id="${esc(w.id)}" data-r="laugh">😂 ${w.laugh}</button>
      <button class="react" data-id="${esc(w.id)}" data-r="cry">😢 ${w.cry}</button>
    </article>`).join("");
}
async function loadWishes() {
  try {
    const response = await fetch("/api/wishes");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Không tải được túi điều ước.");
    wishes = data.wishes || [];
    renderWishes();
  } catch (error) {
    showStatus(error.message, true);
  }
}
async function loadOrnaments() {
  try {
    const response = await fetch("/api/ornaments");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Không tải được đồ trang trí.");
    ornaments = data.ornaments || [];
    const tree = $(".tree");
    tree.querySelectorAll(".community-orn").forEach(node => node.remove());
    ornaments.forEach(item => {
      const node = document.createElement("i");
      node.className = "orn community-orn";
      node.textContent = item.symbol;
      node.title = item.message;
      node.style.left = item.x + "%";
      node.style.top = item.y + "%";
      node.style.color = item.color;
      tree.append(node);
    });
  } catch (error) {
    showStatus(error.message, true);
  }
}
$("#wishForm").addEventListener("submit", async event => {
  event.preventDefault();
  const text = $("#wishText").value.trim();
  if (!text) return;
  const anonymous = $("#anon").checked;
  const names = ["Thỏ Bông Mùa Đông", "Cục Bông Tuyết", "Gấu Ngủ Đông", "Tuần Lộc Lém Lỉnh"];
  const name = anonymous
    ? names[Math.floor(Math.random() * names.length)]
    : ($("#nickname").value.trim() || "Một người bạn");
  const button = event.submitter;
  button.disabled = true;
  try {
    const response = await fetch("/api/wishes", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, name })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Chưa gửi được điều ước.");
    $("#wishText").value = "";
    showStatus("✨ Điều ước đã được gửi vào túi phép màu!");
    await loadWishes();
    $("#tui").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    showStatus(error.message, true);
  } finally { button.disabled = false; }
});
$("#wishes").addEventListener("click", async event => {
  const button = event.target.closest("[data-r]");
  if (!button) return;
  button.disabled = true;
  try {
    const response = await fetch("/api/wishes", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wishId: button.dataset.id, reaction: button.dataset.r, visitorId })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Chưa lưu được cảm xúc.");
    await loadWishes();
  } catch (error) {
    showStatus(error.message, true);
  } finally { button.disabled = false; }
});
$("#decorate").onclick = () => $("#modal").classList.add("open");
$("#close").onclick = () => $("#modal").classList.remove("open");
$("#addOrn").onclick = async () => {
  const message = $("#ornText").value.trim();
  if (!message) return;
  const button = $("#addOrn");
  button.disabled = true;
  try {
    const response = await fetch("/api/ornaments", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Chưa treo được quả châu.");
    $("#ornText").value = "";
    $("#modal").classList.remove("open");
    showStatus("✨ Quả châu của bạn đã được treo lên cây!");
    await loadOrnaments();
  } catch (error) {
    showStatus(error.message, true);
  } finally { button.disabled = false; }
};
$("#sound").onclick = () => {
  $("#sound").innerHTML = '♫ <span>Nhạc đang tắt</span>';
  $("#sound").title = "Nhạc nền sẽ được bật khi bổ sung tệp nhạc.";
};
loadWishes();
loadOrnaments();
// Keep the shared community view fresh across visitors without requiring accounts.
setInterval(() => { loadWishes(); loadOrnaments(); }, 25000);
