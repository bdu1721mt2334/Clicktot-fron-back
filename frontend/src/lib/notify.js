// Purpose: Side notifications (toasts) for the forms: contact, "Talk to Our Experts" and job applications.
//   Uses the `react-toastify` library. It is only downloaded the first time a notification is needed, so it
//   adds nothing to the first page load. Shows at the top-right, just under the header.
let ready;
function load() {
  if (!ready) {
    ready = Promise.all([import("react-toastify"), import("react"), import("react-dom/client")]).then(([t, React, { createRoot }]) => {
      const host = document.createElement("div");
      host.id = "ct-toasts";
      document.body.appendChild(host);
      // just under the header; above every page and pop-up
      const style = document.createElement("style");
      style.textContent = `
        #ct-toasts .Toastify__toast-container{z-index:2147483000}
        #ct-toasts .Toastify__toast-container--top-right{top:88px;right:24px}
        #ct-toasts .Toastify__toast{border-radius:14px;font-size:15px;font-family:inherit;line-height:1.4}
        #ct-toasts .ct-toast-title{font-weight:600;margin:0}
        #ct-toasts .ct-toast-text{margin:2px 0 0;opacity:.85;font-size:14px}
        /* phones: a small message in the corner, only the short title */
        @media (max-width:480px){
          #ct-toasts .Toastify__toast-container--top-right{top:72px;left:auto;right:12px;width:auto;max-width:76vw;transform:none;align-items:flex-end}
          #ct-toasts .Toastify__toast{width:auto;min-height:0;margin:0 0 8px;padding:9px 14px;border-radius:12px;font-size:14px}
          #ct-toasts .ct-toast-text,#ct-toasts .Toastify__close-button{display:none}
        }
      `;
      document.head.appendChild(style);
      const dark = () => document.documentElement.dataset.siteTheme === "dark";
      function Toasts() {
        const [theme, setTheme] = React.useState(dark() ? "dark" : "light");
        React.useEffect(() => {
          // follow the site's day / night switch
          const mo = new MutationObserver(() => setTheme(dark() ? "dark" : "light"));
          mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-theme"] });
          return () => mo.disconnect();
        }, []);
        return React.createElement(t.ToastContainer, {
          position: "top-right",
          theme: theme === "dark" ? "dark" : "colored",
          autoClose: window.matchMedia("(max-width: 480px)").matches ? 3500 : 6000,
          newestOnTop: true,
          closeOnClick: true,
          pauseOnHover: true,
        });
      }
      createRoot(host).render(React.createElement(Toasts));
      const body = (title, text) =>
        React.createElement("div", null,
          React.createElement("p", { className: "ct-toast-title" }, title),
          text ? React.createElement("p", { className: "ct-toast-text" }, text) : null);
      // give the container a frame to mount before the first toast
      return new Promise((r) => requestAnimationFrame(() => r({ toast: t.toast, body })));
    });
  }
  return ready;
}

/** Shows "loading" while `promise` runs, then success or the error's message. Returns the promise's result. */
export async function notifyPromise(promise, { loading, success, successText, error }) {
  load()
    .then(({ toast, body }) =>
      toast.promise(promise, {
        pending: { render: () => body(loading) },
        success: { render: () => body(success, successText) },
        error: { render: ({ data }) => body(error, data?.message || "Please try again.") },
      })
    )
    .catch(() => {});
  return promise;
}

// start downloading it quietly once the page is idle, so the first notification appears instantly
if (typeof window !== "undefined") {
  const warm = () => (window.requestIdleCallback || setTimeout)(() => load().catch(() => {}), { timeout: 6000 });
  if (document.readyState === "complete") setTimeout(warm, 6000);
  else window.addEventListener("load", () => setTimeout(warm, 6000), { once: true });
}
