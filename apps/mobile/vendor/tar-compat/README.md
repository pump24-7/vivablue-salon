# Expo archive extraction compatibility

Expo CLI 54 uses two tar extraction contracts: a filename returning a promise,
and a Node writable stream with `onentry`/filter/strip options. tar 8.1.4 fixes
the archive/symlink findings but requires input and exposes promise completion.

The adapter forwards file extraction and connects the streaming form using
Node's `Duplex.from(async source => ...)`; the iterable is consumed by the
unmodified upstream extractor. It does not buffer the archive, implement a tar
parser or weaken path, symlink, metadata or decompression protections. The
entry-hook spelling is mapped to `onEntry`, preserving Expo's template renames.

This covers Expo's observed extraction calls, not every obsolete tar 7 API.
The exact npm alias retains registry integrity, its upstream license and audit
visibility. Regression tests exercise Expo's actual template-extraction helper,
metadata renames/filtering, malformed streams and symlink containment. Remove
the adapter when the Expo-compatible CLI directly supports the new input API.
