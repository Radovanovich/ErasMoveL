/* ErasMoveL EU Webform Autofill — Popup Controller */

let state = {
  activePayload: null,
  syncedAt: null,
  lastRunReport: null,
  showFloatingBar: true,
  autoFillOnOpen: false,
  activeTab: null,
  isEuFormTab: false,
};

function el(id) {
  return document.getElementById(id);
}

function showToast(text, durationMs = 2600) {
  const node = el("toast");
  node.textContent = text;
  node.classList.remove("hidden");
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => node.classList.add("hidden"), durationMs);
}

function renderReport(report) {
  const list = el("reportList");
  const summary = el("reportSummary");
  list.innerHTML = "";
  if (!report || !Array.isArray(report.sections) || report.sections.length === 0) {
    list.innerHTML = `<li class="muted">Henüz çalıştırılmadı.</li>`;
    summary.textContent = "";
    return;
  }

  summary.textContent = `${report.totalFilled || 0} alan doldu`;
  for (const sec of report.sections) {
    const li = document.createElement("li");
    const hasWarn = sec.missed > 0 || sec.status === "manual";
    li.className = sec.filled > 0 && !hasWarn ? "ok" : hasWarn ? "warn" : "";
    const left = document.createElement("span");
    left.textContent = `${sec.status === "manual" ? "⚠" : sec.filled > 0 ? "✓" : "·"} ${sec.section}`;
    const right = document.createElement("span");
    right.className = "mono-small";
    right.textContent =
      sec.status === "manual"
        ? "El ile (PDF)"
        : `${sec.filled} doldu${sec.missed ? ` · ${sec.missed} elle` : ""}`;
    li.appendChild(left);
    li.appendChild(right);
    list.appendChild(li);
  }
}

function renderState() {
  const hasPayload = Boolean(state.activePayload && state.activePayload.euWebformPayload);
  el("projectEmpty").classList.toggle("hidden", hasPayload);
  el("projectInfo").classList.toggle("hidden", !hasPayload);

  if (hasPayload) {
    const ctx = state.activePayload.euWebformPayload.context || {};
    const orgs = state.activePayload.euWebformPayload.participatingOrganisations?.organisations || [];
    const applicant = orgs[0];
    el("projTitle").textContent = ctx.projectTitle || "(Başlıksız Proje)";
    el("projAction").textContent = ctx.actionCode || "-";
    el("projYear").textContent = `${ctx.callYear || ""} ${ctx.callRound || ""}`.trim();
    el("projOid").textContent = applicant?.oid ? `OID: ${applicant.oid}` : "OID yok";
    const ts = state.syncedAt
      ? new Date(state.syncedAt).toLocaleString("tr-TR")
      : "";
    el("projMeta").textContent = `${applicant?.orgName || ""} · ${ts}`;
  }

  const dot = el("tabStatusDot");
  const statusText = el("tabStatusText");
  if (state.isEuFormTab) {
    dot.className = "dot dot-ok";
    statusText.textContent = "AB Erasmus+ Webform algılandı — doldurmaya hazır.";
  } else {
    dot.className = "dot dot-warn";
    statusText.textContent =
      "Lütfen webgate.ec.europa.eu/app-forms/ proje sayfanızı açın.";
  }

  el("btnFillAll").disabled = !(hasPayload && state.isEuFormTab);
  el("btnFillCurrent").disabled = !(hasPayload && state.isEuFormTab);
  el("btnStop").disabled = !state.isEuFormTab;
  el("chkFloatingBar").checked = state.showFloatingBar;
  el("chkAutoFill").checked = state.autoFillOnOpen;

  renderReport(state.lastRunReport);
}

async function sendToActiveTab(message) {
  if (!state.activeTab?.id) {
    throw new Error("Aktif sekme bulunamadı.");
  }
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(state.activeTab.id, message, (res) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(res);
      }
    });
  });
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  state.activeTab = tab || null;
  state.isEuFormTab = Boolean(
    tab?.url && tab.url.startsWith("https://webgate.ec.europa.eu/app-forms/")
  );

  chrome.runtime.sendMessage({ type: "ERASMOVEL_GET_STATE" }, (res) => {
    if (res && res.ok) {
      state.activePayload = res.activePayload;
      state.syncedAt = res.syncedAt;
      state.lastRunReport = res.lastRunReport;
      state.showFloatingBar = res.showFloatingBar;
      state.autoFillOnOpen = res.autoFillOnOpen;
    }
    renderState();
  });
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "ERASMOVEL_PROGRESS_UPDATE" && msg.report) {
    state.lastRunReport = msg.report;
    renderReport(msg.report);
  }
});

el("btnFillAll").addEventListener("click", async () => {
  try {
    el("btnFillAll").disabled = true;
    showToast("Tüm bölümler sırayla dolduruluyor…");
    const res = await sendToActiveTab({
      type: "ERASMOVEL_RUN_FILL_ALL",
      payload: state.activePayload,
    });
    if (res?.report) {
      state.lastRunReport = res.report;
      renderReport(res.report);
      showToast(`Tamamlandı: ${res.report.totalFilled} alan dolduruldu.`);
    }
  } catch (err) {
    showToast(`Hata: ${err.message}`, 4000);
  } finally {
    renderState();
  }
});

el("btnFillCurrent").addEventListener("click", async () => {
  try {
    showToast("Mevcut sayfa dolduruluyor…");
    const res = await sendToActiveTab({
      type: "ERASMOVEL_RUN_FILL_CURRENT",
      payload: state.activePayload,
    });
    if (res?.report) {
      state.lastRunReport = res.report;
      renderReport(res.report);
      showToast(`${res.report.totalFilled} alan dolduruldu.`);
    }
  } catch (err) {
    showToast(`Hata: ${err.message}`, 4000);
  }
});

el("btnStop").addEventListener("click", async () => {
  try {
    await sendToActiveTab({ type: "ERASMOVEL_STOP_FILL" });
    showToast("Durdurma isteği gönderildi.");
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  }
});

el("chkFloatingBar").addEventListener("change", (e) => {
  const checked = Boolean(e.target.checked);
  state.showFloatingBar = checked;
  chrome.runtime.sendMessage({ type: "ERASMOVEL_SET_PREFS", showFloatingBar: checked });
});

el("chkAutoFill").addEventListener("change", (e) => {
  const checked = Boolean(e.target.checked);
  state.autoFillOnOpen = checked;
  chrome.runtime.sendMessage({ type: "ERASMOVEL_SET_PREFS", autoFillOnOpen: checked });
  showToast(
    checked
      ? "Proje sayfasına girince otomatik doldurma açıldı."
      : "Otomatik doldurma kapatıldı."
  );
});

el("jsonFileInput").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    chrome.runtime.sendMessage(
      { type: "ERASMOVEL_STORE_PAYLOAD", payload: parsed },
      (res) => {
        if (res?.ok) {
          state.activePayload = parsed;
          state.syncedAt = res.syncedAt;
          state.lastRunReport = null;
          renderState();
          showToast("JSON projesi eklentiye yüklendi!");
        } else {
          showToast("Geçersiz JSON şeması (euWebformSchemaV1 gerekli).", 4000);
        }
      }
    );
  } catch {
    showToast("JSON dosyası okunamadı.", 3500);
  } finally {
    e.target.value = "";
  }
});

el("btnCopyDiagnostics").addEventListener("click", async () => {
  if (!state.isEuFormTab) {
    showToast("Önce AB form sayfasını açın.");
    return;
  }
  try {
    const res = await sendToActiveTab({ type: "ERASMOVEL_COLLECT_DOM_DIAGNOSTICS" });
    if (res?.diagnostics) {
      await navigator.clipboard.writeText(JSON.stringify(res.diagnostics, null, 2));
      showToast(`${res.diagnostics.controls.length} alan yapısı panoya kopyalandı.`);
    }
  } catch (err) {
    showToast(`Hata: ${err.message}`, 4000);
  }
});

el("btnClear").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "ERASMOVEL_CLEAR_PAYLOAD" }, () => {
    state.activePayload = null;
    state.syncedAt = null;
    state.lastRunReport = null;
    renderState();
    showToast("Yüklü proje temizlendi.");
  });
});

init();
