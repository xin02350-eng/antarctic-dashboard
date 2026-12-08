# Native Lenovo browser acceptance

The existing Windows Lenovo browser (`SLBrowser`) was tested through native UI controls, separately from the in-app browser. A new temporary window was created; the user's original window was retained. The test used the existing browser profile, without clearing its cache or changing browser, proxy, VPN, security, notification or privacy settings. No claim is made that this was a cold-cache, VPN-free mainland connection or a 360 engine-switching test. No browser or other software was installed.

The public canonical app was visited in a restored window and then maximized. The following were observed through accessibility text and actual window screenshots:

- Mission displayed the mast, solar structure, rectangular branded enclosure, ground, snow and original background/copy. Near, Above and Wide controls accepted input and the camera composition changed. The controls were tested after normal page scrolling moved them clear of an unrelated Windows toast; the toast's settings were not changed.
- Network displayed the blue-line Earth and the original geographic data label. The accessible globe description includes Nanjing, Northeast Harbin and Antarctica. Subsequent visits after Mission and Hardware also displayed the globe. This does not prove canvas identity or quantify switching latency.
- The Mission observation anchor, summary and latest-100 temperature chart displayed correctly. Partially scrolled Mission/background regions remained rendered.
- Environment Trends provided latest-100 / 24-hour / All Trends controls and the explicit sampling-time / temperature-unit axis label. All Trends loaded 15,883 valid temperature samples and showed the existing V2 upgrade spans 2026-10-23–2026-10-27 and 2026-10-27–2026-12-05.
- After full history had been loaded for the chart, Records still displayed `100 / 16735` with Refresh and the bottom earlier-records control. Password entry/unlock was not repeated in this native run; it is covered by the prior in-app acceptance and existing suite.
- Analysis retained data coverage, battery state and the task timeline.
- Hardware displayed both original photographs, engineering information and its three-dimensional structure. Its first structure selection showed a loading interval before the complete scene appeared. That interval was not timed, so no duration or cause is inferred from the screenshots alone. The instrument frame has its original `profile=instrument` URL, distinct from Mission's `profile=hero`.

The live summary changed from 16,734 to 16,735 records during the visit; this observes updates in that session, not an end-to-end upload-to-render latency guarantee. The browser toolbar exposed an IE-mode-labelled control, but the label alone was not used to classify the actual rendering engine or claim that the new meta hint caused a switch.

The temporary window was restored to its original size and closed. A fresh app inventory confirmed that its window ID was absent, while the original browser window remained. No website source or runtime was modified for this native check, and native screenshots/accessibility dumps containing unrelated browser chrome were not copied into this public report.
