# Requirements and current status

Source: [the user's shared PanelTone conversation](https://chatgpt.com/share/6b2495a3-5b60-83e8-8deb-aad465f7968d), retrieved for this scaffold. The chat describes an earlier deployed prototype; its source code was not provided. Status below describes this workspace only.

| Requirement from the conversation                  | Workspace status                                                                                      |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Responsive single-page web application             | Starter React SPA and responsive styles                                                               |
| Capture or upload 3–8 panel photographs            | Camera/file intake, local originals and resized copies sent for AI review; persistent storage pending |
| Year and brand dropdowns, model text input         | Starter inputs present                                                                                |
| Country-specific supplier selection                | Country-code input and four supplier-system labels; coverage data pending                             |
| Unique work-order UID with numbered saved versions | Shared validation and database constraints; server allocation and persistence pending                 |
| Version history                                    | Data-model boundary only                                                                              |
| Temporary colour preview, never saved              | Manual local swatch; AI-generated preview pending                                                     |
| AI review across multiple photographs              | Local-only OpenAI review connected to the SPA; calibrated paint-code matching remains pending         |
| Top three closest paint-code predictions           | Candidate type and module boundary; CIELAB/CIEDE2000/reference pipeline pending                       |
| Mixing weights and toner codes                     | Verified-formula schema and module boundary; calculator pending                                       |
| Download/import supplier charts and guidelines     | Import boundary; requires authorized supplier sources                                                 |
| Username/password login and secure sessions        | User/session tables and module boundary; login pending                                                |
| Video analysis                                     | Research/future scope; photo workflow comes first                                                     |

## Constraints to preserve

- The draft has an editable workshop work-order number, independent of the internal work-order UUID. It updates the page heading and currently lasts only until reload; persistence remains pending.
- Accept 3–8 distinct photographs for a saved analysis version. Browser validation improves feedback; the future server must enforce it independently.
- A work-order UUID is unique globally. Its version number is a positive integer unique within that order. Allocate it on the server inside a transaction.
- Save vehicle details per version so an older snapshot does not change when a later draft is edited.
- Store temporary swatches only in React state. Reject extra preview fields in the save contract.
- Keep API keys on the server.
- Separate AI image-quality assessment from mathematical matching and authoritative supplier data.
- Mixing weights must come from verified formulas, with toner codes and source revisions. Missing formula data must produce an unavailable result.
- The source chat proposed passwords of at least 16 characters, temporary lockout after five failed attempts and 30-minute sessions. These are planned requirements, not implemented guarantees.

The initial supplier names are PPG Envirobase High Performance, BASF Glasurit 90 Line, Axalta Cromax Pro and Sikkens Autowave. Inclusion is not a claim of supplier authorization, data access or regional availability.
