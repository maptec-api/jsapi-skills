function ensureStylesheet(id, href) {
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

function loadScript(src, id) {
  const existing = document.getElementById(id);
  if (existing?.dataset.loaded === "true") return Promise.resolve();
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error(`Failed to load script: ${src}`)),
        { once: true }
      );
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = id;
    script.async = true;
    script.src = src;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

/** 与 AiBuddy 一致：全局 script 注入，避免 npm 包与 test/dev Key 环境不一致 */
export async function ensureMaptec() {
  const base = typeof __MAPTEC_SDK_BASE__ === "string" ? __MAPTEC_SDK_BASE__ : "/lib";
  if (globalThis.Maptec) return globalThis.Maptec;
  ensureStylesheet("maptec-lib-css", `${base}/maptec.css`);
  await loadScript(`${base}/Maptec.js`, "maptec-lib-js");
  const Maptec = globalThis.Maptec;
  if (!Maptec) {
    throw new ReferenceError("Maptec is not defined after loading SDK script");
  }
  if (typeof Maptec.setApiKey === "function") {
    const descriptor = Object.getOwnPropertyDescriptor(Maptec, "apiKey");
    if (!descriptor?.set && descriptor?.configurable !== false) {
      Object.defineProperty(Maptec, "apiKey", {
        configurable: true,
        enumerable: true,
        get() {
          return typeof Maptec.getApiKey === "function" ? Maptec.getApiKey() : undefined;
        },
        set(value) {
          Maptec.setApiKey(value || "");
        },
      });
    }
  }
  return Maptec;
}

export function maptecSdkSourceLabel() {
  return typeof __MAPTEC_SDK_SOURCE__ === "string" ? __MAPTEC_SDK_SOURCE__ : "unknown";
}