# UK institution directory verification

Imported 54,547 official records across seven licensed source datasets. Official codes are the deduplication key; multiple service codes may describe the same physical address. This count is not a count of unique hospitals or a complete national register.

| Dataset | Records | Coverage |
| --- | ---: | --- |
| ODS GP practices (ACTIVE, RO76, no close date) | 6,551 | England and Wales |
| ODS Northern Ireland GP practices | 305 | Northern Ireland |
| ODS NHS trust sites (no legal end date) | 34,720 | England and Wales |
| NHSBSA pharmaceutical list, 2026/27 Q2 | 10,502 | England |
| Public Health Scotland GP practices, October 2026 | 879 | Scotland |
| Public Health Scotland hospital lookup | 244 | Scotland |
| Public Health Scotland dispenser contacts, August 2026 | 1,346 | Scotland |

Sources and licence are linked in each catalogue record. Official NHS trust sites are labelled NHS care sites, not all hospitals. Scottish dispensers are not automatically declared community pharmacies. Missing phone numbers, hours or verification are not fabricated.

Google Places search and details use authenticated server calls on explicit user intent, with bounded input, a UK country check, field masks, no retries on provider errors, attribution and no permanent content import. Google content is not placed on the existing Leaflet map. Live Google behaviour remains unverified in the sandbox, as required by platform guidance.

Checks:
- 13 policy/CSV tests passed.
- The deployed official import completed all seven sources, after replacing the memory-heavy parser with an incremental reader.
- Real Arran War Memorial Hospital record and source code A101H verified in the running UI.
- Public catalogue, anonymous Google-search gate, authenticated search button and admin-only refresh control verified in the running UI.
- Desktop 1280×1800 and mobile 393×852 checked; no mobile horizontal overflow.
- Invalid authorization returned 401 on both deployed functions without Google requests.
- Latest preview build entry: build OK.

Private clinics, some national pharmacy registers and all hospital classifications are not fully covered by these seven sources. Google search complements coverage; it cannot guarantee every institution or complete reviews/photos.
