# Metro image parser compatibility

Metro 0.83 uses both synchronous filename and byte-buffer calls. Upstream
image-size 2.3 fixes the image-parser denial-of-service findings but removes
synchronous filename support. This adapter reads at most 512 KiB of an image
header, closes the descriptor and calls the unmodified upstream byte parser.
The limit matches the upstream file helper; no image-format logic is copied.

Only Metro's synchronous contract and the upstream type helpers are supported.
This is not a replacement for the old library's unused asynchronous callback API.
The exact upstream npm alias keeps its license/integrity and advisory visibility.
Full Metro asset loading, malformed content and both-platform exports are tested.
Remove this adapter when the Expo-compatible Metro supports the new file API.
