# Photo and scan quality checks

Post-demo design. The desktop demo checks the extracted fields of readable text PDFs as specified in the [API contract](interface.md). Use one plausibility rule for both workflows.

## Proposed local pipeline

1. Preserve the uploaded bytes unchanged. Work on a copy, and record the original's SHA-256 when filed.
2. Before extraction, use OpenCV to flag likely cut-off pages, low resolution, blur, and glare. Calibrate thresholds using synthetic test photos with known defects. Evaluate exposure and contrast on the detected page.
3. For an image that passes, use `Qwen3-VL-4B-Instruct-GGUF` locally to read the visible text and fields. Validate the output and preserve original page numbers for scans.
4. Use the same key-field and amount checks as in the [API contract](interface.md). Compare net, VAT, and gross only when the document shows all three. A missing comparison is a skipped check.
5. For a failed image check, request a new photo or scan and block filing for that upload in the backend. For a plausibility warning, show the fields as read-only and let the user retake the photo or confirm filing. Only name and folder are editable. A green result means the enabled checks raised no warnings.

These checks do not determine statutory invoice completeness, whether a scan can replace paper, or whether the document satisfies a retention requirement. Preserve the digital original, including any embedded invoice data.

Pin and verify the OpenCV dependency for offline Windows installation when this work starts. Calibrate with synthetic files before handling personal documents.
