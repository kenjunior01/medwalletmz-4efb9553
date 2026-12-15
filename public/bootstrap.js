(function () {
  try {
    var stored = localStorage.getItem("theme");
    var systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    var theme = stored === "light" || stored === "dark" ? stored : systemTheme;
    if (theme === "dark") document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = theme;
  } catch {
    // Theme preferences are optional.
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    window.__deferredInstallPrompt = event;
    document.dispatchEvent(new CustomEvent("pwaInstallable"));
  });

  window.addEventListener("appinstalled", function () {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "APP_INSTALLED" });
    }
  });
})();
