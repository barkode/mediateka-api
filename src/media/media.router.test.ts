import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });

  it("rejects an id with a malformed URL escape", async () => {
    const res = await agent.get("/media/%ZZ");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.path");
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  describe("filtered by type", () => {
    beforeEach(async () => {
      const items = [
        { title: "Book five", type: "book", status: "completed", rating: 5 },
        { title: "Movie", type: "movie", status: "completed", rating: 4 },
        { title: "Book planned", type: "book", status: "planned" },
        { title: "Series", type: "series", status: "planned" },
        { title: "Book three", type: "book", status: "completed", rating: 3 },
        { title: "Game", type: "game", status: "planned" },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
    });

    it.each([
      ["book", ["Book three", "Book planned", "Book five"]],
      ["movie", ["Movie"]],
      ["series", ["Series"]],
      ["game", ["Game"]],
    ])(
      "returns only items of the type %s, newest first",
      async (type, titles) => {
        const res = await agent.get(`/media?type=${type}`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
          items: titles.map((title) => ({ title, type })),
          totalItems: titles.length,
          totalPages: 1,
        });
      },
    );

    it("returns items of all types without a type", async () => {
      const res = await agent.get("/media");

      expect(res.body).toMatchObject({ totalItems: 6 });
    });

    it("applies the type and status filters together", async () => {
      const res = await agent.get("/media?type=book&status=completed");

      expect(res.body).toMatchObject({
        items: [{ title: "Book three" }, { title: "Book five" }],
        totalItems: 2,
      });
    });

    it("sorts the filtered list before dividing it into pages", async () => {
      const first = await agent.get(
        "/media?type=book&sort=rating_desc&perPage=2",
      );
      const second = await agent.get(
        "/media?type=book&sort=rating_desc&perPage=2&page=2",
      );

      expect(first.body).toMatchObject({
        items: [{ title: "Book five" }, { title: "Book three" }],
        totalItems: 3,
        totalPages: 2,
      });
      expect(second.body).toMatchObject({
        items: [{ title: "Book planned" }],
        totalItems: 3,
        totalPages: 2,
      });
    });

    it("returns an empty list when no item matches", async () => {
      const res = await agent.get("/media?type=game&status=completed");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [],
        totalItems: 0,
        totalPages: 0,
      });
    });

    it("returns no items and the real totals after the last page", async () => {
      const res = await agent.get("/media?type=book&page=9");

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: [],
        page: 9,
        totalItems: 3,
        totalPages: 1,
      });
    });
  });

  it.each([
    ["an unknown value", "type=comic"],
    ["an empty value", "type="],
    ["a value in upper case", "type=BOOK"],
    ["a repeated parameter", "type=book&type=game"],
    ["a repeated parameter with the same value", "type=book&type=book"],
  ])("rejects a type with %s", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type", [
      'Invalid option: expected one of "book"|"movie"|"series"|"game"',
    ]);
  });

  describe("sorted by rating", () => {
    beforeEach(async () => {
      const items = [
        { title: "Five old", status: "completed", rating: 5 },
        { title: "Planned old", status: "planned" },
        { title: "Three", status: "completed", rating: 3 },
        { title: "Completed unrated", status: "completed" },
        { title: "Five new", status: "completed", rating: 5 },
        { title: "Planned new", status: "planned" },
      ];
      for (const item of items) {
        await agent.post("/media").send({ ...item, type: "book" });
      }
    });

    it("lists the highest ratings first and unrated items last", async () => {
      const res = await agent.get("/media?sort=rating_desc");

      expect(res.body).toMatchObject({
        items: [
          { title: "Five new" },
          { title: "Five old" },
          { title: "Three" },
          { title: "Planned new" },
          { title: "Completed unrated" },
          { title: "Planned old" },
        ],
        totalItems: 6,
      });
    });

    it("lists the lowest ratings first and unrated items last", async () => {
      const res = await agent.get("/media?sort=rating_asc");

      expect(res.body).toMatchObject({
        items: [
          { title: "Three" },
          { title: "Five new" },
          { title: "Five old" },
          { title: "Planned new" },
          { title: "Completed unrated" },
          { title: "Planned old" },
        ],
        totalItems: 6,
      });
    });

    it("sorts the filtered list before dividing it into pages", async () => {
      const res = await agent.get(
        "/media?status=completed&sort=rating_asc&page=2&perPage=2",
      );

      expect(res.body).toMatchObject({
        items: [{ title: "Five old" }, { title: "Completed unrated" }],
        totalItems: 4,
        totalPages: 2,
      });
    });

    it("sorts the filtered list from the highest rating across pages", async () => {
      const res = await agent.get(
        "/media?status=completed&sort=rating_desc&page=2&perPage=2",
      );

      expect(res.body).toMatchObject({
        items: [{ title: "Three" }, { title: "Completed unrated" }],
        totalItems: 4,
        totalPages: 2,
      });
    });

    it("orders items with the same rating by creation date, not by id", async () => {
      // The item with the higher id gets the earlier creation date.
      await prisma.mediaItem.updateMany({
        where: { title: "Five new" },
        data: { createdAt: new Date("2020-01-01T00:00:00Z") },
      });

      const res = await agent.get("/media?sort=rating_desc&perPage=2");

      expect(res.body).toMatchObject({
        items: [{ title: "Five old" }, { title: "Five new" }],
      });
    });

    it("moves an item that is no longer completed to the unrated items", async () => {
      const item = await prisma.mediaItem.findFirstOrThrow({
        where: { title: "Three" },
      });
      await agent.patch(`/media/${item.id}`).send({ status: "planned" });

      const res = await agent.get("/media?sort=rating_asc");

      expect(res.body).toMatchObject({
        items: [
          { title: "Five new" },
          { title: "Five old" },
          { title: "Planned new" },
          { title: "Completed unrated" },
          { title: "Three", rating: null },
          { title: "Planned old" },
        ],
      });
    });

    it.each(["rating_desc", "rating_asc"])(
      "lists the newest items first with %s when the filter leaves only unrated items",
      async (sort) => {
        const res = await agent.get(`/media?status=planned&sort=${sort}`);

        expect(res.body).toMatchObject({
          items: [{ title: "Planned new" }, { title: "Planned old" }],
        });
      },
    );

    it.each(["rating_desc", "rating_asc"])(
      "lists the newest items first with %s when no item is rated",
      async (sort) => {
        await prisma.mediaItem.deleteMany({ where: { rating: { not: null } } });

        const res = await agent.get(`/media?sort=${sort}`);

        expect(res.body).toMatchObject({
          items: [
            { title: "Planned new" },
            { title: "Completed unrated" },
            { title: "Planned old" },
          ],
        });
      },
    );
  });

  describe("sorted by title, completion date or type", () => {
    beforeEach(async () => {
      const items = [
        { title: "dune", type: "movie", status: "completed" },
        { title: "#Alive", type: "movie", status: "planned" },
        { title: "Portal 10", type: "game", status: "planned" },
        { title: "Тіні", type: "book", status: "completed" },
        { title: "Portal 2", type: "game", status: "completed" },
        { title: "Dark", type: "series", status: "in_progress" },
        { title: "Dune", type: "book", status: "planned" },
      ];
      for (const item of items) {
        await agent.post("/media").send(item);
      }
      // The same day, in an order that differs from the creation order.
      const completions = [
        ["dune", "2026-05-01T12:00:00.002Z"],
        ["Тіні", "2026-05-01T12:00:00.003Z"],
        ["Portal 2", "2026-05-01T12:00:00.001Z"],
      ] as const;
      for (const [title, completedAt] of completions) {
        await prisma.mediaItem.updateMany({
          where: { title },
          data: { completedAt: new Date(completedAt) },
        });
      }
    });

    it.each([
      [
        "title_asc",
        ["Dark", "Dune", "dune", "Portal 2", "Portal 10", "Тіні", "#Alive"],
      ],
      [
        "title_desc",
        ["Тіні", "Portal 10", "Portal 2", "Dune", "dune", "Dark", "#Alive"],
      ],
      [
        "completed_at_desc",
        ["Тіні", "dune", "Portal 2", "Dune", "Dark", "Portal 10", "#Alive"],
      ],
      [
        "completed_at_asc",
        ["Portal 2", "dune", "Тіні", "Dune", "Dark", "Portal 10", "#Alive"],
      ],
      [
        "type_asc",
        ["Dune", "Тіні", "Portal 2", "Portal 10", "#Alive", "dune", "Dark"],
      ],
      [
        "type_desc",
        ["Dark", "#Alive", "dune", "Portal 2", "Portal 10", "Dune", "Тіні"],
      ],
    ])("lists all items in the order of %s", async (sort, titles) => {
      const res = await agent.get(`/media?sort=${sort}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: titles.map((title) => ({ title })),
        totalItems: 7,
        totalPages: 1,
      });
    });

    it.each(["title_asc", "title_desc"])(
      "orders equal titles by creation date, not by id, with %s",
      async (sort) => {
        // The item with the higher id gets the earlier creation date.
        await prisma.mediaItem.updateMany({
          where: { title: "Dune" },
          data: { createdAt: new Date("2020-01-01T00:00:00Z") },
        });

        const res = await agent.get(`/media?sort=${sort}&page=1&perPage=6`);

        const { items } = res.body as { items: { title: string }[] };
        const titles = items.map(({ title }) => title);
        expect(titles.indexOf("dune")).toBe(titles.indexOf("Dune") - 1);
      },
    );

    it("returns the same item fields as the unsorted list", async () => {
      const sorted = await agent.get("/media?type=series&sort=title_asc");
      const unsorted = await agent.get("/media?type=series");

      expect(sorted.body).toEqual(unsorted.body);
    });

    it.each([
      ["title_asc", ["dune", "Portal 2"], ["Тіні"]],
      ["completed_at_desc", ["Тіні", "dune"], ["Portal 2"]],
      ["type_asc", ["Тіні", "Portal 2"], ["dune"]],
    ])(
      "applies the filter, then %s, then the pages",
      async (sort, firstPage, secondPage) => {
        const query = `/media?status=completed&sort=${sort}&perPage=2`;
        const first = await agent.get(query);
        const second = await agent.get(`${query}&page=2`);

        expect(first.body).toMatchObject({
          items: firstPage.map((title) => ({ title })),
          totalItems: 3,
          totalPages: 2,
        });
        expect(second.body).toMatchObject({
          items: secondPage.map((title) => ({ title })),
          page: 2,
          totalItems: 3,
          totalPages: 2,
        });
      },
    );

    it("returns no items and the real totals after the last page", async () => {
      const res = await agent.get("/media?sort=title_asc&page=9");

      expect(res.body).toMatchObject({
        items: [],
        page: 9,
        totalItems: 7,
        totalPages: 1,
      });
    });

    it.each([
      "type=game&sort=type_asc",
      "type=game&sort=type_desc",
      "type=game&status=planned&sort=completed_at_asc",
      "type=game&status=planned&sort=completed_at_desc",
    ])("lists the newest items first when all are equal: %s", async (query) => {
      await agent.post("/media").send({ title: "Hades", type: "game" });

      const res = await agent.get(`/media?${query}`);

      const expected = query.includes("planned")
        ? ["Hades", "Portal 10"]
        : ["Hades", "Portal 2", "Portal 10"];
      expect(res.body).toMatchObject({
        items: expected.map((title) => ({ title })),
      });
    });

    it("moves an item that is no longer completed to the undated items", async () => {
      const item = await prisma.mediaItem.findFirstOrThrow({
        where: { title: "Тіні" },
      });
      await agent.patch(`/media/${item.id}`).send({ status: "planned" });

      const res = await agent.get("/media?sort=completed_at_desc");

      expect(res.body).toMatchObject({
        items: [
          { title: "dune" },
          { title: "Portal 2" },
          { title: "Dune" },
          { title: "Dark" },
          { title: "Тіні", completedAt: null },
          { title: "Portal 10" },
          { title: "#Alive" },
        ],
      });
    });
  });

  it.each([
    ["an unknown field", "sort=status_asc"],
    ["an unknown direction", "sort=rating_up"],
    ["no direction", "sort=rating"],
    ["a title without a direction", "sort=title"],
    ["an empty value", "sort="],
    ["a value in upper case", "sort=RATING_DESC"],
    ["a title sort in upper case", "sort=TITLE_ASC"],
    ["a repeated parameter", "sort=rating_desc&sort=rating_asc"],
  ])("rejects a sort with %s", async (_name, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort", [
      'Invalid option: expected one of "rating_desc"|"rating_asc"|"title_asc"|"title_desc"|"completed_at_asc"|"completed_at_desc"|"type_asc"|"type_desc"',
    ]);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items when sorted by title", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?sort=title_asc");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items of the requested type", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });
});
