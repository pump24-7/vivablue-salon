// query-string 7 calls require('decode-uri-component') as a function.
// Upstream 0.5.1 fixes the malformed-input DoS cases but exports ESM default.
// Keep the upstream implementation (and npm advisory tracking), adapting only
// its export shape for Node >=22.13 and Metro/Babel.
module.exports = require('decode-uri-component-upstream').default;
