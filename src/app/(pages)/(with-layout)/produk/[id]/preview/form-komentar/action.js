"use server";
import prisma from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/response";
import { Schema } from "./schema";
import { revalidatePath } from "next/cache";

export async function action(formData) {
   const parsed = Schema.safeParse(formData);

   if (!parsed.success) {
      return errorResponse(parsed.error.flatten().fieldErrors);
   }

   const { produkId, ...input } = parsed.data;

   const data = await prisma.review.create({
      data: {
         ...input,
         produk: {
            connect: { id: produkId },
         },
      },
   });

   revalidatePath(`/produk/${produkId}/preview`);

   return successResponse(data);
}
