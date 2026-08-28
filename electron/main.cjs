const { app, BrowserWindow, net, protocol, session } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const DIST_DIR = path.resolve(__dirname, "..", "dist");

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: { standard: true, secure: true, supportFetchAPI: true, allowServiceWorkers: true },
  },
]);

function resolveDistFile(requestUrl) {
  const requestPath = decodeURIComponent(new URL(requestUrl).pathname).replace(/^\/+/, "") || "index.html";
  const filePath = path.resolve(DIST_DIR, requestPath);
  if (filePath !== DIST_DIR && !filePath.startsWith(`${DIST_DIR}${path.sep}`)) return null;
  return filePath;
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: "#171916",
    title: "Gesture Forge",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.ELECTRON_START_URL;
  // Desktop builds open the instrument directly; the static landing page remains the web entrypoint.
  mainWindow.loadURL(devUrl || "app://./app.html");
}

app.whenReady().then(() => {
  protocol.handle("app", (request) => {
    const filePath = resolveDistFile(request.url);
    if (!filePath) return new Response("Not found", { status: 404 });
    return net.fetch(pathToFileURL(filePath).toString());
  });

  const grantCamera = (_webContents, permission, callback, details) => {
    const videoOnly = !details?.mediaTypes || details.mediaTypes.includes("video");
    callback(permission === "media" && videoOnly);
  };
  session.defaultSession.setPermissionRequestHandler(grantCamera);
  session.defaultSession.setPermissionCheckHandler((_webContents, permission, _origin, details) => {
    const videoOnly = !details?.mediaTypes || details.mediaTypes.includes("video");
    return permission === "media" && videoOnly;
  });

  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
