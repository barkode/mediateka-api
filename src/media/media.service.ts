import createError from "http-errors";
import { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../db/prisma.ts";
import { applyCompletionRule } from "./completion-rule.ts";
import type {
  CreateMediaInput,
  ListMediaQuery,
  MediaSortValue,
  UpdateMediaInput,
} from "./media.schema.ts";
import { sortByTitle, type SortDirection } from "./title-order.ts";

const MEDIA_NOT_FOUND = "Media item not found";

const mediaSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  rating: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MediaItemSelect;

export type MediaItem = Prisma.MediaItemGetPayload<{
  select: typeof mediaSelect;
}>;

const newestFirst: Prisma.MediaItemOrderByWithRelationInput[] = [
  { createdAt: "desc" },
  { id: "desc" },
];

// SQLite cannot sort by the title order, so the service sorts these in code.
const titleSorts = {
  title_asc: "asc",
  title_desc: "desc",
} satisfies Partial<Record<MediaSortValue, SortDirection>>;

type TitleSort = keyof typeof titleSorts;

const sortOrders = {
  rating_desc: { rating: { sort: "desc", nulls: "last" } },
  rating_asc: { rating: { sort: "asc", nulls: "last" } },
  completed_at_desc: { completedAt: { sort: "desc", nulls: "last" } },
  completed_at_asc: { completedAt: { sort: "asc", nulls: "last" } },
  type_asc: { type: "asc" },
  type_desc: { type: "desc" },
} satisfies Record<
  Exclude<MediaSortValue, TitleSort>,
  Prisma.MediaItemOrderByWithRelationInput
>;

type MediaPage = {
  items: MediaItem[];
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

export async function list(
  userId: number,
  { type, status, sort, page, perPage }: ListMediaQuery,
): Promise<MediaPage> {
  const where = { userId, type, status };
  if (sort === "title_asc" || sort === "title_desc") {
    return listByTitle(where, titleSorts[sort], page, perPage);
  }
  const [items, totalItems] = await Promise.all([
    prisma.mediaItem.findMany({
      where,
      select: mediaSelect,
      orderBy:
        sort === undefined ? newestFirst : [sortOrders[sort], ...newestFirst],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.mediaItem.count({ where }),
  ]);
  return {
    items,
    page,
    perPage,
    totalItems,
    totalPages: Math.ceil(totalItems / perPage),
  };
}

async function listByTitle(
  where: Prisma.MediaItemWhereInput & { userId: number },
  direction: SortDirection,
  page: number,
  perPage: number,
): Promise<MediaPage> {
  // One transaction, so that an item cannot disappear between the two reads.
  return prisma.$transaction(async (tx) => {
    const titles = await tx.mediaItem.findMany({
      where,
      select: { id: true, title: true },
      orderBy: newestFirst,
    });
    const start = (page - 1) * perPage;
    const pageIds = sortByTitle(titles, direction)
      .slice(start, start + perPage)
      .map(({ id }) => id);
    const pageItems = await tx.mediaItem.findMany({
      where: { userId: where.userId, id: { in: pageIds } },
      select: mediaSelect,
    });
    const itemsById = new Map(pageItems.map((item) => [item.id, item]));
    return {
      items: pageIds.flatMap((id) => itemsById.get(id) ?? []),
      page,
      perPage,
      totalItems: titles.length,
      totalPages: Math.ceil(titles.length / perPage),
    };
  });
}

export async function getById(userId: number, id: number): Promise<MediaItem> {
  const item = await prisma.mediaItem.findFirst({
    where: { id, userId },
    select: mediaSelect,
  });
  if (item === null) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
  return item;
}

export async function create(
  userId: number,
  input: CreateMediaInput,
): Promise<MediaItem> {
  const now = new Date();
  const state = applyCompletionRule(null, input, now);
  return prisma.mediaItem.create({
    data: {
      title: input.title,
      type: input.type,
      ...state,
      userId,
      createdAt: now,
    },
    select: mediaSelect,
  });
}

export async function update(
  userId: number,
  id: number,
  input: UpdateMediaInput,
): Promise<MediaItem> {
  const current = await getById(userId, id);
  const state = applyCompletionRule(current, input, new Date());
  try {
    return await prisma.mediaItem.update({
      where: { id, userId },
      data: { title: input.title, type: input.type, ...state },
      select: mediaSelect,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      throw createError(404, MEDIA_NOT_FOUND);
    }
    throw error;
  }
}

export async function remove(userId: number, id: number): Promise<void> {
  const { count } = await prisma.mediaItem.deleteMany({
    where: { id, userId },
  });
  if (count === 0) {
    throw createError(404, MEDIA_NOT_FOUND);
  }
}
