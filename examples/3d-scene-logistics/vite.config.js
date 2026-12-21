import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv } from "vite";

function maptecLibPlugin(libDir) {
  return {
    name: "maptec-lib-static",
    configureServer(server) {
      server.middlewares.use("/lib", (req, res, next) => {
        const name = req.url.split("?")[0].slice(1);
        if (!["Maptec.js", "maptec.css"].includes(name)) return next();
        const file = path.join(libDir, name);
        if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
          next();
          return;
        }
        const type = name.endsWith(".css") ? "text/css" : "application/javascript";
        res.setHeader("Content-Type", type);
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig(({ mode, command, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiKey = env.MAPTEC_JSAPI_KEY || env.VITE_MAPTEC_API_KEY || "";
  const dir = env.MAPTEC_LIB_DIR?.trim();
  const libDir = command === "serve" && !isPreview && dir ? path.resolve(dir) : null;
  if (libDir && !["Maptec.js", "maptec.css"].every(name => fs.existsSync(path.join(libDir, name)))) {
    throw new Error("MAPTEC_LIB_DIR 应包含 Maptec.js 和 maptec.css");
  }
  const useLocalLib = Boolean(libDir);
  const sdkBase = useLocalLib ? "/lib" : "https://unpkg.com/@maptec/maptec-js@1.8.0";

  return {
    define: {
      __MAPTEC_JSAPI_KEY__: JSON.stringify(command === "build" ? "" : apiKey),
      __MAPTEC_SDK_BASE__: JSON.stringify(sdkBase),
      __MAPTEC_SDK_SOURCE__: JSON.stringify(
        useLocalLib ? "本地 SDK" : "unpkg:@maptec/maptec-js@1.8.0"
      ),
    },
    plugins: useLocalLib ? [maptecLibPlugin(libDir)] : [],
    server: { port: 5199, host: "127.0.0.1" },
  };
});
