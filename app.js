const $ = (s) => document.querySelector(s);
const visitorId = (() => {
  let id = localStorage.getItem("ccx-visitor");
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()); localStorage.setItem("ccx-visitor", id); }
  return id;
})();
let wishes = [];
let ornaments = [];
let audioCtx = null; let musicTimer = null; let musicOn = false;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function showStatus(message, error = false) {
  $("#wishStatus").textContent = message;
  $("#wishStatus").style.color = error ? "#ffb8b8" : "var(--gold)";
}

function celebrate(message) {
  const flight = $("#santaFlight");
  $("#santaMessage").textContent = message || "Ho ho ho! Một điều ước đang trên đường đến rồi!";
  flight.classList.remove("fly"); void flight.offsetWidth; flight.classList.add("fly");
  const stage = document.querySelector(".tree-stage");
  if (stage) { stage.classList.remove("magic-burst"); void stage.offsetWidth; stage.classList.add("magic-burst"); }
}
function startChristmasMusic() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioCtx = audioCtx || new AudioContext(); audioCtx.resume(); musicOn = true;
  const notes = [659.25,783.99,880,783.99,659.25,587.33,523.25,587.33]; let i = 0;
  const play = () => {
    if (!musicOn || !audioCtx) return;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = "sine"; osc.frequency.value = notes[i++ % notes.length];
    gain.gain.setValueAtTime(.0001,audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.035,audioCtx.currentTime+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.62);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime+.65);
  };
  play(); musicTimer = setInterval(play,720);
}
function stopChristmasMusic() { musicOn = false; if (musicTimer) clearInterval(musicTimer); }


function renderCommunityNotes() {
  const root = $("#communityNotes");
  if (!root) return;
  if (!wishes.length) {
    root.innerHTML = '<div class="empty">✨ Những lời nhắn đầu tiên sắp xuất hiện ở đây.</div>';
    return;
  }
  const picks = [...wishes].sort(() => Math.random() - .5).slice(0, Math.min(4, wishes.length));
  root.innerHTML = picks.map(w => '<article class="community-note"><p>“' + esc(w.text) + '”</p><small>✦ ' + esc(w.name) + '</small></article>').join("");
}
\nfunction renderWishes() {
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
    renderWishes();\n    renderCommunityNotes();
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
    celebrate("Ông già Noel đã nhận được điều ước của bạn! 🎅");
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
    celebrate("Ho ho ho! Ông già Noel vừa treo món quà cảm xúc lên cây! 🎁");
    await loadOrnaments();
  } catch (error) {
    showStatus(error.message, true);
  } finally { button.disabled = false; }
};
$("#sound").onclick = () => {
  if (!musicOn) { startChristmasMusic(); $("#sound").innerHTML = '♫ <span>Đang phát</span>'; }
  else { stopChristmasMusic(); $("#sound").innerHTML = '♫ <span>Nhạc</span>'; }
};
$("#writeSanta").onclick = () => $("#santaModal").classList.add("open");
$("#santaClose").onclick = () => $("#santaModal").classList.remove("open");
$("#sendSantaLetter").onclick = () => {
  const letter = $("#santaLetter").value.trim();
  if (!letter) { $("#santaLetter").focus(); return; }
  $("#santaModal").classList.remove("open"); $("#santaLetter").value = "";
  celebrate("Ông già Noel đang bay đến nhận lá thư của bạn! ✉️");
  $("#santaReply").textContent = "🎅 Ho ho ho! Ông già Noel đã nhận được thư của bạn và cất thật cẩn thận vào túi quà Bắc Cực. Cảm ơn bạn đã chia sẻ điều ước. Mong phép màu sẽ ghé thăm bạn nhé!";
  $("#santaReply").classList.add("show");
};
$("#receiveGift").onclick = () => {
  celebrate("Ông già Noel mang quà đến cho bạn đây! 🎁");
  const gifts = [
    "🎁 Một chiếc hộp nhỏ mở ra: Mong bạn luôn có đủ can đảm để bắt đầu, đủ dịu dàng để yêu thương và đủ may mắn để gặp những điều tốt lành.",
    "✨ Món quà của bạn là một lời nhắc: Bạn đã cố gắng rất nhiều rồi. Hãy tự hào về chính mình và đừng quên dành cho bản thân một cái ôm.",
    "🔔 Bắc Cực gửi bạn một chút bình yên, một trái tim ấm áp và thật nhiều bất ngờ dễ thương trong năm mới!"
  ];
  $("#santaReply").textContent = gifts[Math.floor(Math.random() * gifts.length)];
  $("#santaReply").classList.remove("show"); void $("#santaReply").offsetWidth; $("#santaReply").classList.add("show");
};
loadWishes();
loadOrnaments();
// Keep the shared community view fresh across visitors without requiring accounts.
setInterval(() => { loadWishes(); loadOrnaments(); }, 25000);
