/* ErasMoveL Web ↔ Extension Bridge Content Script */
(() => {
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.origin !== window.location.origin) return;
    const data = event.data;
    if (!data || data.source !== "erasmovel-web") return;

    if (data.type === "ERASMOVEL_PING_EXTENSION") {
      window.postMessage(
        {
          source: "erasmovel-extension",
          type: "ERASMOVEL_PONG_EXTENSION",
          version: "1.0.0",
        },
        window.location.origin
      );
      return;
    }

    if (data.type === "ERASMOVEL_SYNC_EU_PAYLOAD") {
      chrome.runtime.sendMessage(
        { type: "ERASMOVEL_STORE_PAYLOAD", payload: data.payload },
        (res) => {
          const err = chrome.runtime.lastError;
          window.postMessage(
            {
              source: "erasmovel-extension",
              type: "ERASMOVEL_SYNC_EU_PAYLOAD_ACK",
              ok: Boolean(!err && res && res.ok),
              syncedAt: res?.syncedAt || null,
              error: err ? err.message : res?.error || null,
            },
            window.location.origin
          );
        }
      );
    }
  });
})();
