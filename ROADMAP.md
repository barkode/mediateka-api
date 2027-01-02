# Roadmap, in priority order

- done: API documentation: an OpenAPI description in `docs/openapi.yaml` and a Swagger UI page; when an endpoint changes, the description is updated together with the code
- in progress: sort the list by rating
- todo: filter the list by type
- done: a malformed URL escape in the item id, such as `GET /media/%ZZ`, gives 500; it must give 400
- todo: sort the list by other fields: title, completion date, type
- todo: choose the direction of the default order by creation date, for example, the oldest items first
- todo: sort the list by several fields at the same time
- todo: filter the list by rating, for example, only 4 and 5
