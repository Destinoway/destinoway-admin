import { buildFrontendUrl } from "./cmsUrl";

export function openWebsiteDraftPreview(loadDraft) {
  const url = new URL(buildFrontendUrl("/cms-preview"));
  const nonce = window.crypto.randomUUID();
  url.hash = new URLSearchParams({ nonce, adminOrigin: window.location.origin }).toString();
  const tab = window.open(url, "_blank");
  if (!tab) return Promise.reject(new Error("Allow pop-ups to open the website preview."));

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      window.removeEventListener("message", receive);
      window.clearTimeout(timeout);
    };
    const fail = (error) => {
      cleanup();
      tab.close();
      reject(error);
    };
    const receive = async (event) => {
      if (event.origin !== url.origin || event.source !== tab ||
          event.data?.type !== "cms-preview-ready" || event.data.nonce !== nonce) return;

      window.removeEventListener("message", receive);
      try {
        const draft = await loadDraft();
        if (!draft || tab.closed) throw new Error("The draft could not be opened.");
        tab.postMessage({ type: "cms-preview-draft", nonce, draft }, url.origin);
        cleanup();
        resolve();
      } catch (error) {
        fail(error);
      }
    };
    const timeout = window.setTimeout(() => {
      fail(new Error("The website preview did not respond. Check the configured frontend URL."));
    }, 20000);
    window.addEventListener("message", receive);
  });
}
