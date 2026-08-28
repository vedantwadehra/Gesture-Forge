const demo = document.querySelector(".demo-frame video");
const fallback = document.querySelector(".demo-fallback");

demo?.addEventListener("loadeddata", () => {
  if (fallback) fallback.style.opacity = "0";
});
demo?.addEventListener("error", () => {
  if (fallback) fallback.style.opacity = "1";
});
if (demo?.readyState >= 2 && fallback) fallback.style.opacity = "0";

async function linkLatestDownloads() {
  const windowsLink = document.querySelector("#windows-download");
  const macLink = document.querySelector("#mac-download");
  if (!windowsLink || !macLink) return;

  try {
    const response = await fetch("https://api.github.com/repos/vedantwadehra/Gesture-Forge/releases/latest", {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) return;

    const assets = (await response.json()).assets || [];
    const windowsAsset = assets.find((asset) => /-win-x64\.exe$/i.test(asset.name));
    const macAsset = assets.find((asset) => /-mac-(arm64|x64)\.dmg$/i.test(asset.name));
    if (windowsAsset?.browser_download_url) windowsLink.href = windowsAsset.browser_download_url;
    if (macAsset?.browser_download_url) macLink.href = macAsset.browser_download_url;
  } catch {
    // Release page fallbacks remain usable when the GitHub API is unavailable.
  }
}

linkLatestDownloads();
