# URI decoder compatibility entry

Expo Router 6 uses query-string 7, which expects a callable CommonJS decoder.
The fixed upstream decode-uri-component 0.5.1 publishes an ESM default export.
This adapter unwraps that export without copying or changing the decoder.

The exact upstream package is installed through an npm alias, retains its MIT
license and registry integrity, and remains visible to npm audit. Node 22.13+
supports the synchronous ESM require used by development tools; Metro/Jest
transform the ESM source for the application. Consumer tests cover actual
query-string parsing, malformed inputs and English/Spanish values.

Remove this adapter once the Expo-compatible router dependency accepts the fixed
decoder's export directly. Do not remove or silence future upstream advisories.
