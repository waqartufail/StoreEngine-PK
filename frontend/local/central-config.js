// Optional. Set once to the public HTTPS address of your hosted Natur-Wala app.
// Leave empty when using the shared file-based checkout service.
window.NATUR_WALA_PLATFORM = "";

// Folder mode: the platform Owner enters one public Google WEB client ID here.
// Merchants enable the newsletter sign-in option separately in Promotions.
window.NATUR_WALA_GOOGLE_CLIENT_ID = "";

// Optional shared file-based checkout hosted in your GitHub Codespace.
// Use the public HTTPS forwarded port origin, without /health or /api.
window.NATUR_WALA_CHECKOUT_ORIGIN = "";

// Enable only after migrating checkout-service to Cloudflare Workers.
// These two Firebase web configuration values are public (not service keys).
window.NATUR_WALA_AUTH_MODE = "";
window.NATUR_WALA_FIREBASE_API_KEY = "";
