let patchedHtml = null;

// Receive the patched HTML from the loader pagen
self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "SET_HTML") {
        patchedHtml = event.data.html;
        event.ports[0]?.postMessage({ ok: true });
    }
});

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);

    // Only modify SAME-ORIGIN requests
    if (url.origin !== self.location.origin) {
        return; // Let external scripts load normally
    }

    // Serve the patched GTA IV page on /play with COOP/COEP headers
    if (url.pathname.endsWith("/play") && patchedHtml) {
        event.respondWith(
            new Response(patchedHtml, {
                headers: {
                    "Content-Type": "text/html; charset=utf-8",
                    "Cross-Origin-Opener-Policy": "same-origin",
                    "Cross-Origin-Embedder-Policy": "require-corp",
                },
            })
        );
        return;
    }

    event.respondWith((async () => {
        const response = await fetch(event.request);

        // Clone body safely
        const body = await response.blob();

        const newHeaders = new Headers(response.headers);

        // Required for SharedArrayBuffer
        newHeaders.set("Cross-Origin-Opener-Policy", "same-origin");
        newHeaders.set("Cross-Origin-Embedder-Policy", "require-corp");

        // Required for WASM streaming
        if (event.request.url.endsWith(".wasm")) {
            newHeaders.set("Content-Type", "application/wasm");
        }

        return new Response(body, {
            status: response.status,
            statusText: response.statusText,
            headers: newHeaders
        });
    })());
});
