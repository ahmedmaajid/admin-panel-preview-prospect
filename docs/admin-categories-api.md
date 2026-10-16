# Admin category API contract

The frontend is available in Admin → Products → Category. Backend routes are intentionally not implemented. The page uses real API responses; it does not seed or simulate saved categories.

## Endpoints

| Method | Endpoint | Success response |
| --- | --- | --- |
| GET | `/api/admin/categories` | `200 { "categories": [category] }` |
| POST | `/api/admin/categories` | `201 { "category": category }` |
| PATCH | `/api/admin/categories/:id` | `200 { "category": category }` |
| DELETE | `/api/admin/categories/:id` | `204` with no body |

Each returned category must include a string `_id` and all schema fields. GET should return hidden categories too, sorted by order then name. Use `Cache-Control: no-store`.

POST and PATCH receive the same editable fields (the form sends a full payload):

```json
{
  "name": "2027 Year Planners",
  "slug": "2027-year-planners",
  "description": "",
  "image": { "url": "", "publicId": "" },
  "order": 0,
  "isFeatured": true,
  "isActive": true
}
```

Return failures as `{ "error": "A helpful message" }`. Suggested statuses: 400/422 invalid input, 401 unauthenticated, 403 forbidden, 404 missing category, 409 duplicate slug or category referenced by products, 503 database unavailable. The page displays the error and retains the draft. Successful writes must return the persisted category, including `_id`.

## Backend requirements

- Require an authenticated, active administrator for every endpoint. Check same-origin/CSRF protection for writes.
- Whitelist editable fields; never spread request data into MongoDB filters or update operators. Validate IDs, scalar types, payload size and booleans.
- Match frontend constraints: trimmed name 1–120 characters; slug 1–140 lowercase ASCII letters/numbers separated by single hyphens; description up to 2000 characters; optional HTTPS image URL up to 2048 characters without embedded credentials; optional public ID up to 255 characters; integer order 0–2147483647.
- Enforce unique slugs with the MongoDB index and catch duplicate-key errors (client checks cannot prevent races).
- Reject deletion of a category used by any product with 409; let the admin hide it or reassign products first. Ensure concurrent product creation cannot leave orphaned references.
- Never trust a submitted Cloudinary public ID as authority to delete arbitrary assets. Verify asset ownership before cleanup.
- Apply request rate limits and return safe errors without connection strings or internal diagnostics.

## Initial data

Seed these once using an explicit setup script with upserts by slug and `$setOnInsert`, so future runs preserve admin edits. All are active with empty description and image fields. These are initial database records, not fixed frontend options.

| Name | Slug | Order | Featured |
| --- | --- | --- | --- |
| 2027 Year Planners | 2027-year-planners | 0 | true |
| Notebooks | notebooks | 1 | false |
| Personalised Stationery | personalised-stationery | 2 | false |
| Gift Sets | gift-sets | 3 | false |
| Corporate Gifting | corporate-gifting | 4 | false |

## Existing data compatibility

The prior Category schema used `image: String` and a `parent` field. Before deploying the new schema, migrate string images to `{ url: oldImage, publicId: "" }`, fill missing visibility/featured defaults, and audit existing slugs for duplicates/case collisions. The new schema no longer declares `parent`; existing MongoDB fields are not automatically deleted. The list editor tolerates legacy string images while you prepare this migration.

No database records were written by this UI task. Storefront code should subsequently query these categories rather than use static category mappings. Restart the development server after changing the Mongoose schema, because its model registry caches compiled models.
