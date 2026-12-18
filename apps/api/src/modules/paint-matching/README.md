# Paint matching module

Planned pipeline: controlled image sampling → sRGB/CIELAB conversion → CIEDE2000 comparison → filtering by vehicle and supplier data → top-three ranked reference candidates. Keep image-quality assessment separate from numeric colour matching.

Implement and validate each stage using known colour samples and reference values. Return explicit uncertainty for uncalibrated photographs, metallic/pearl finishes, fading and missing reference data. This scaffold contains no reference paint codes and does not fabricate predictions.
