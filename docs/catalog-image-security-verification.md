# Selected catalog and medical-image review

Rule: clinical documents are private to their owners; commercial catalogs,
professional directory information and educational references remain readable
by their intended audiences. Previously settled records are unchanged.

## Checked surfaces

- `med-images`: live bucket, object count and all related policies inspected.
  The bucket was empty. Repository search across web, mobile and functions
  found no current callers; the legacy AI setup describes private per-user
  clinical image storage. Changed the bucket to private and its SELECT policy
  to authenticated owner-bound reads. Upload and delete rules are unchanged.
- Real disposable-user test uploaded an image, listed it as owner, generated
  and downloaded a 60-second signed link, refused anonymous listing/public
  URL access and upload into another user's folder, then deleted the image.
  `scripts/test_medical_image_privacy.py` keeps this regression scenario.
- Doctor catalog and clinic affiliations: inspected schema, policies, column
  privileges and public catalog function source. Private license number and
  document columns are inaccessible to anon/authenticated roles. A real
  authenticated read of those columns was denied. The doctors directory was
  opened and captured successfully; no extra catalog restrictions applied.
- ClinicDashboard affiliation query: read code; it uses directory membership
  data and separately fetches identity needed for clinic workflow.
- Specialty catalog: registration/search consumers identified; real anonymous
  catalog read succeeded. Only reference names/descriptions are stored.
- Veterinary web page and mobile facility repository: read queries and
  displayed fields; phone/address/email are institutional public contacts.
- StoreDetail product query: read available-product catalog access; table has
  product descriptions, prices and images, not customers' orders or payments.
- useCompliance micro-insurance product query: read code and schema; catalog
  definitions/prices are separate from policies and claims.
- useEssentialMedicines: read code and schema; medication reference material,
  not individual prescriptions or clinical data.
- health_facilities and influencer_picks: full live schema/policies inspected.
  They contain directory and promotion records respectively. No current direct
  callers were found for these two tables in web/mobile source. No clinical
  credentials, patient records or private documents are stored there.
- Existing five patient demonstration accounts and national-manager account:
  existence confirmed. Previously removed hardcoded account seed credentials
  are not reintroduced. Invalidating existing credentials remains blocked on
  explicit confirmation because it changes access to existing accounts.

## Outcome

One image-storage finding fixed; nine public-catalog findings reviewed and
ignored as inapplicable with individual explanations. Two credential findings
remain active awaiting authorisation. No other findings were changed.

Live authenticated storage regression passed. Test image was deleted and
bucket object count returned to zero. Latest preview build log reported OK.
No native mobile build or advanced penetration test was run.