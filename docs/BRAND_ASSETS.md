# Bundled Viva Blue artwork

On December 5, 2026 the original website URL responded HTTP 200:

https://vivabluesalon.com/images/33c922f60b7167724cbc786ad2dfe8c4.png

The file was visually checked against the official blue script/flower salon logo and tagline. Exact original bytes are bundled in `apps/mobile/assets/viva-blue-logo.png` and `apps/admin/public/brand/viva-blue-logo.png`. SHA-256: `4914138c0ea852a52b6aa9ee50a936765bd529dc7b0a7a851c1c073dfcd49201`.

The mobile `BrandLogo` and admin now render the local file, so website availability no longer controls branding at startup. Expo also uses this source for development icons and the light splash screen. No logo was redrawn or recolored; existing blue/lilac UI tokens are preserved. Earlier reports of a 404 remain historical observations.

Owner approval is still required for store-quality icon treatment, a sufficiently high-resolution original (iOS requires a 1024-pixel store icon without transparency), Android adaptive-icon safe areas and screenshot photography rights. Generated/resized development icons do not establish approval or improve source resolution. Review the actual native launch screen and icon on both device platforms before setting the brand-assets release gate.
