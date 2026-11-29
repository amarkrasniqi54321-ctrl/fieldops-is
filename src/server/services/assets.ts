import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";

const inventoryCode = z.string()
  .transform((value) => value.trim().toUpperCase())
  .pipe(z.string().min(1).max(40));
const name = z.string().max(100).trim().min(1);
const location = z.string().max(100).trim().min(1);
const description = z.string().max(1000);
export const assetIdSchema = z.uuid();
export const assetCreateSchema = z.strictObject({ inventoryCode, name, location, description: description.default("") });
export const assetUpdateSchema = z.strictObject({ inventoryCode, name, location, description })
  .partial().refine((value) => Object.keys(value).length > 0);

type CreateInput = z.infer<typeof assetCreateSchema>;
type UpdateInput = z.infer<typeof assetUpdateSchema>;
const assetSelect = { id: true, inventoryCode: true, name: true, location: true, description: true, createdAt: true, updatedAt: true } as const;

export class AssetError extends Error {
  constructor(public readonly status: 404 | 409, message: string) { super(message); }
}

function mapWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") throw new AssetError(409, "Inventory code already exists.");
    if (error.code === "P2003") throw new AssetError(409, "Asset is referenced by a ticket.");
    if (error.code === "P2025") throw new AssetError(404, "Asset not found.");
  }
  throw error;
}

export async function listAssets(db: PrismaClient, page: number, pageSize: number) {
  // Read count and page from the same snapshot. Very large page numbers return
  // an empty page without forwarding an out-of-range OFFSET to PostgreSQL.
  return db.$transaction(async (tx) => {
    const total = await tx.asset.count();
    const skip = (page - 1) * pageSize;
    const items = skip >= total ? [] : await tx.asset.findMany({
      select: assetSelect, orderBy: [{ inventoryCode: "asc" }, { id: "asc" }], skip, take: pageSize,
    });
    return { items, total, page, pageSize };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
}

export async function getAsset(db: PrismaClient, id: string) {
  const asset = await db.asset.findUnique({ where: { id }, select: assetSelect });
  if (!asset) throw new AssetError(404, "Asset not found.");
  return asset;
}

export async function createAsset(db: PrismaClient, data: CreateInput) {
  try { return await db.asset.create({ data, select: assetSelect }); }
  catch (error) { return mapWriteError(error); }
}

export async function updateAsset(db: PrismaClient, id: string, input: UpdateInput) {
  const data: Prisma.AssetUpdateInput = {};
  if (input.inventoryCode !== undefined) data.inventoryCode = input.inventoryCode;
  if (input.name !== undefined) data.name = input.name;
  if (input.location !== undefined) data.location = input.location;
  if (input.description !== undefined) data.description = input.description;
  try { return await db.asset.update({ where: { id }, data, select: assetSelect }); }
  catch (error) { return mapWriteError(error); }
}

export async function deleteAsset(db: PrismaClient, id: string): Promise<void> {
  // The existing RESTRICT foreign key is authoritative, including deleted tickets
  // and concurrent inserts. No separate check-then-delete race is needed.
  try { await db.asset.delete({ where: { id } }); }
  catch (error) { mapWriteError(error); }
}
