// Pick-your-driver map: client switch. ON for everyone since 21 Dec 2026 (Lee: every member must see the map button,
// not only devices with the preview switch). The server switch (ride_map_settings.enabled) is separate and still decides.
// Per-device off switch for support: ?owpdm=0 stores "0" on this device; ?owpdm=1 clears it.
const KEY = "ow-pdm-preview";
const applyLink = () => {
  try {
    const v = new URLSearchParams(window.location.search).get("owpdm");
    if (v === "0") localStorage.setItem(KEY, "0");
    else if (v === "1") localStorage.removeItem(KEY);
  } catch {}
};
applyLink();
export const pdmUi = () => {
  applyLink();
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
};
