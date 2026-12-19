// Pick-your-driver map: client switch. Default OFF. The server switch (ride_map_settings.enabled) is separate and also OFF.
// Preview only: localStorage "ow-pdm-preview" = "1" on this device.
export const pdmUi = () => {
  try {
    return localStorage.getItem("ow-pdm-preview") === "1";
  } catch {
    return false;
  }
};
