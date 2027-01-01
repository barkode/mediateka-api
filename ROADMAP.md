# Roadmap, in priority order

- done: API documentation: an OpenAPI description in `docs/openapi.yaml` and a Swagger UI page; when an endpoint changes, the description is updated together with the code
- todo: sort the list by rating
- todo: filter the list by type
- done: a malformed URL escape in the item id, such as `GET /media/%ZZ`, gives 500; it must give 400
