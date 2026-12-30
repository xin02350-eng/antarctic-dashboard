// Only the published sample is accessible to the web client.
window.DMS_TELEMETRY_ACCESS=Object.freeze({
  isUnlocked:()=>false,
  visibleRows:rows=>rows.slice(0,100)
});
