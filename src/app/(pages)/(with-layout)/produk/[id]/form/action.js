"use server";
import { errorResponse, successResponse } from "@/lib/response";
import prisma from "@/lib/prisma";
import { generateKodeProduk, slugify } from "@/lib/utils";
import { Schema } from "./schema";

export async function action(formData) {
   try {
      const parsed = Schema.safeParse(formData);

      if (!parsed.success) {
         console.log("Validation errors:", parsed.error.flatten().fieldErrors);
         return errorResponse(parsed.error.flatten().fieldErrors);
      }

      const { id, images, kategori, satuan, harga, stock, ...input } =
         parsed.data;

      // Format images
      const formattedImages = images.map((img) => ({
         fileId: img.fileId,
         imageUrl: img.imageUrl,
      }));

      // Gunakan transaction
      return await prisma.$transaction(async (tx) => {
         if (id) {
            // 1. Ambil images yang ada
            const existingImages = await tx.image.findMany({
               where: { produkId: id },
               select: { fileId: true },
            });

            const existingFileIds = existingImages.map((img) => img.fileId);
            const newFileIds = formattedImages.map((img) => img.fileId);

            // 2. Identifikasi images yang perlu dihapus
            const toDelete = existingFileIds.filter(
               (fileId) => !newFileIds.includes(fileId)
            );

            // 3. Hapus images yang tidak digunakan
            if (toDelete.length > 0) {
               await tx.image.deleteMany({
                  where: {
                     fileId: { in: toDelete },
                     produkId: id,
                  },
               });
            }

            // 4. Identifikasi images yang perlu ditambahkan
            const toCreate = formattedImages.filter(
               (img) => !existingFileIds.includes(img.fileId)
            );

            // 5. Update produk
            const data = await tx.produk.update({
               where: { id },
               data: {
                  ...input,
                  harga: Number(harga),
                  stock: Number(stock),
                  kategori: { connect: { slug: kategori } },
                  satuan: { connect: { id: satuan } },
                  images: {
                     create: toCreate,
                  },
               },
               include: {
                  images: true,
                  kategori: true,
                  satuan: true,
               },
            });

            return successResponse({
               data,
               message: "produk berhasil diperbarui",
            });
         } else {
            // CREATE baru
            const data = await tx.produk.create({
               data: {
                  ...input,
                  kode: generateKodeProduk(),
                  harga: Number(harga),
                  stock: Number(stock),
                  kategori: { connect: { slug: kategori } },
                  satuan: { connect: { id: satuan } },
                  images: {
                     create: formattedImages,
                  },
               },
               include: {
                  images: true,
                  kategori: true,
                  satuan: true,
               },
            });

            return successResponse({
               data,
               message: "produk berhasil dibuat",
            });
         }
      });
   } catch (error) {
      console.error("Error in product action:", error);
      return errorResponse("Terjadi kesalahan pada server.");
   }
}
