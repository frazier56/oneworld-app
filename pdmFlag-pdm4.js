// Pick-your-driver map: client switch. Default OFF. The server switch (ride_map_settings.enabled) is separate.
// Preview: localStorage "ow-pdm-preview" = "1" on this device. Link switch: ?owpdm=1 sets it, ?owpdm=0 clears it.
const KEY = "ow-pdm-preview";
const applyLink = () => {
  try {
    const v = new URLSearchParams(window.location.search).get("owpdm");
    if (v === "1") localStorage.setItem(KEY, "1");
    else if (v === "0") localStorage.removeItem(KEY);
  } catch {}
};
applyLink();
export const pdmUi = () => {
  applyLink();
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
