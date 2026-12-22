/* ErasMoveL EU Webform Autofill — MV3 Background Service Worker */

const STORAGE_KEYS = {
  ACTIVE_PAYLOAD: "erasmovel_active_payload",
  SYNCED_AT: "erasmovel_synced_at",
  LAST_RUN_REPORT: "erasmovel_last_run_report",
  SHOW_FLOATING_BAR: "erasmovel_show_floating_bar",
  AUTO_FILL_ON_OPEN: "erasmovel_auto_fill_on_open",
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get([STORAGE_KEYS.SHOW_FLOATING_BAR], (res) => {
    if (typeof res[STORAGE_KEYS.SHOW_FLOATING_BAR] === "undefined") {
      chrome.storage.local.set({ [STORAGE_KEYS.SHOW_FLOATING_BAR]: true });
    }
  });
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return false;

  if (msg.type === "ERASMOVEL_STORE_PAYLOAD") {
    const payload = msg.payload;
    if (!payload || payload.schemaVersion !== "euWebformSchemaV1" || !payload.euWebformPayload) {
      sendResponse({ ok: false, error: "invalid_schema_version" });
      return false;
    }
    const syncedAt = new Date().toISOString();
    chrome.storage.local.set(
      {
        [STORAGE_KEYS.ACTIVE_PAYLOAD]: payload,
        [STORAGE_KEYS.SYNCED_AT]: syncedAt,
        [STORAGE_KEYS.LAST_RUN_REPORT]: null,
      },
      () => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ ok: true, syncedAt });
        }
      }
    );
    return true;
  }

  if (msg.type === "ERASMOVEL_GET_STATE") {
    chrome.storage.local.get(Object.values(STORAGE_KEYS), (res) => {
      sendResponse({
        ok: true,
        activePayload: res[STORAGE_KEYS.ACTIVE_PAYLOAD] || null,
        syncedAt: res[STORAGE_KEYS.SYNCED_AT] || null,
        lastRunReport: res[STORAGE_KEYS.LAST_RUN_REPORT] || null,
        showFloatingBar: res[STORAGE_KEYS.SHOW_FLOATING_BAR] !== false,
        autoFillOnOpen: Boolean(res[STORAGE_KEYS.AUTO_FILL_ON_OPEN]),
      });
    });
    return true;
  }

  if (msg.type === "ERASMOVEL_SAVE_RUN_REPORT") {
    chrome.storage.local.set(
      { [STORAGE_KEYS.LAST_RUN_REPORT]: msg.report || null },
      () => sendResponse({ ok: true })
    );
    return true;
  }

  if (msg.type === "ERASMOVEL_SET_PREFS") {
    const patch = {};
    if (typeof msg.showFloatingBar === "boolean") {
      patch[STORAGE_KEYS.SHOW_FLOATING_BAR] = msg.showFloatingBar;
    }
    if (typeof msg.autoFillOnOpen === "boolean") {
      patch[STORAGE_KEYS.AUTO_FILL_ON_OPEN] = msg.autoFillOnOpen;
    }
    chrome.storage.local.set(patch, () => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === "ERASMOVEL_CLEAR_PAYLOAD") {
    chrome.storage.local.remove(
      [STORAGE_KEYS.ACTIVE_PAYLOAD, STORAGE_KEYS.SYNCED_AT, STORAGE_KEYS.LAST_RUN_REPORT],
      () => sendResponse({ ok: true })
    );
    return true;
  }

  return false;
});
