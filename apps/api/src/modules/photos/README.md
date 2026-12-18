# Photographs module

The SPA currently keeps files in browser memory. Add authenticated multipart upload routes, content-signature checks, decoded-dimension limits, metadata removal and an object-storage adapter here. Reuse the shared 10 MB per-photo limit and supported JPEG/PNG/WebP formats. Enforce 3–8 distinct photos when committing a work-order version.

Object storage should use private keys and owner-scoped access. Retain originals only according to an explicit retention policy. Do not fetch arbitrary image URLs supplied by clients. Device camera capture needs testing on physical iOS and Android devices; HTTPS or localhost is required for future live browser camera access.
