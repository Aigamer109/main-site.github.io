self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);

    // Only modify SAME-ORIGIN requests
    if (url.origin !== self.location.origin) {
        return; // Let external scripts load normally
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