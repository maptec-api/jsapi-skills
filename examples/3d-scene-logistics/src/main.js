import { ensureMaptec, maptecSdkSourceLabel } from "./loadMaptecSdk.js";
import { PARK_ANCHOR, createPark } from "./park.js";
import * as builders from "./scene-builders.js";

const statusEl = document.getElementById("status");
function setStatus(text) {
  statusEl.textContent = text;
}

function resolveApiKey() {
  const fromEnv = typeof __MAPTEC_JSAPI_KEY__ === "string" ? __MAPTEC_JSAPI_KEY__ : "";
  if (fromEnv.trim()) return fromEnv.trim();
  return (
    window.localStorage.getItem("MAPTEC_JSAPI_KEY") ||
    window.prompt("请输入 MAPTEC_JSAPI_KEY（仅本地演示）") ||
    ""
  ).trim();
}

function waitForMapLoad(mapInstance, timeoutMs = 45_000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("地图 load 超时：请检查 API Key 与网络"));
    }, timeoutMs);
    const onError = (event) => {
      const detail = event?.error?.message || String(event?.error || event);
      cleanup();
      reject(new Error(`地图加载失败：${detail}`));
    };
    const onLoad = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      clearTimeout(timer);
      mapInstance.off("error", onError);
      mapInstance.off("load", onLoad);
    };
    mapInstance.on("error", onError);
    mapInstance.once("load", onLoad);
  });
}

async function init() {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    setStatus(
      "未提供 MAPTEC_JSAPI_KEY。\n启动前执行：export MAPTEC_JSAPI_KEY=<Key>\n（或沿用 VITE_MAPTEC_API_KEY / .env）"
    );
    return;
  }
  const Maptec = await ensureMaptec();
  Maptec.apiKey = apiKey;

  const map = new Maptec.Map({
    container: "map",
    style: "light",
    center: PARK_ANCHOR,
    zoom: 16,
    pitch: 55,
    bearing: -25,
  });

  await waitForMapLoad(map);
  const park = createPark(map, Maptec, builders, setStatus);
  const actions = [
    ["btn-red-roof", park.redRoof],
    ["btn-move-office", park.moveOffice],
    ["btn-rebuild", park.rebuild],
  ];
  async function run(action) {
    try {
      setStatus("正在更新园区…");
      const message = await action();
      setStatus(message + "\nSDK：" + maptecSdkSourceLabel());
    } catch (error) {
      console.error(error);
      setStatus("更新失败：" + error.message);
    }
  }
  for (const [id, action] of actions) {
    document.getElementById(id).addEventListener("click", () => run(action));
  }
  window.addEventListener("pagehide", (event) => {
    if (!event.persisted) park.dispose();
  });
  await run(park.rebuild);
}

init().catch((err) => {
  console.error(err);
  setStatus("失败：" + err.message);
});
