Third-party libraries, unmodified, kept here so the Lab works without contacting other websites.

- pdfjs/: PDF.js 6.5.438 (legacy build), Mozilla, Apache License 2.0. Source: npm pdfjs-dist@6.5.438, files `legacy/build/pdf.min.mjs` and `legacy/build/pdf.worker.min.mjs`, unmodified.
  SHA-256: pdf.min.mjs 522ad2c83bc8a0010e7f0cc60d0892b77c8d2bf2c9702dc12288311d94270f42; pdf.worker.min.mjs b4c8353ded0d88d2e2009574a29eb4e0c3ff7e942ecdf51ef5f71566a9667f31.
  Used to read PDF sources (Research Design) and printed conversations (Research Interaction). The same files are in the SPL Research Companion (`extension/vendor/pdfjs/`). Security review: docs/extension/PDF-IMPORT.md.
- mammoth/: Mammoth 1.13.0, Michael Williamson, BSD 2-Clause. Source: npm mammoth@1.13.0
