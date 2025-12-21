"use server";

import prisma from "@/lib/prisma";

export async function getProduk({
   search,
   limit = 6,
   kategori,
   page = 1,
   sortBy = "createdAt",
   sortOrder = "desc",
}) {
   const skip = (page - 1) * limit;

   const where = {
      AND: [
         search
            ? {
                 OR: [
                    { nama: { contains: search, mode: "insensitive" } },
                    { deskripsi: { contains: search, mode: "insensitive" } },
                    { kode: { contains: search, mode: "insensitive" } },
                 ],
              }
            : {},
         kategori
            ? {
                 kategori: {
                    slug: kategori,
                 },
              }
            : {},
      ],
   };

   // Validasi sort field
   const validSortFields = [
      "createdAt",
      "updatedAt",
      "nama",
      "view",
      "harga",
      "stock",
   ];
   const orderField = validSortFields.includes(sortBy) ? sortBy : "createdAt";
   const orderDirection = sortOrder.toLowerCase() === "asc" ? "asc" : "desc";

   const [data, total] = await prisma.$transaction([
      prisma.produk.findMany({
         take: limit,
         skip: skip,
         where: where,
         include: {
            kategori: { select: { nama: true, slug: true } },
            satuan: { select: { nama: true } },
            images: { select: { imageUrl: true } },
            _count: {
               // Tambahkan ini
               select: {
                  detailTransaksi: true,
               },
            },
         },
         orderBy: {
            [orderField]: orderDirection,
         },
      }),
      prisma.produk.count({ where: where }),
   ]);

   return {
      data: data,
      meta: {
         page: page,
         limit: limit,
         total: total,
         totalPages: Math.ceil(total / limit),
         hasNext: page * limit < total,
         hasPrev: page > 1,
         sortBy: orderField,
         sortOrder: orderDirection,
         search: search || null,
         kategori: kategori || null,
      },
   };
}

export async function deleteProduk(id) {
   try {
      // Cek apakah produk memiliki transaksi
      const produk = await prisma.produk.findUnique({
         where: { id },
         include: {
            _count: {
               select: {
                  detailTransaksi: true,
               },
            },
            images: true,
         },
      });

      if (!produk) {
         return {
            success: false,
            message: "Produk tidak ditemukan",
         };
      }

      // Jika produk memiliki transaksi, tidak bisa dihapus
      if (produk._count.detailTransaksi > 0) {
         return {
            success: false,
            message: `Produk memiliki ${produk._count.detailTransaksi} transaksi, tidak dapat dihapus`,
            data: produk,
         };
      }

      // Mulai transaksi database
      await prisma.$transaction(async (prisma) => {
         // Hapus images terlebih dahulu
         if (produk.images && produk.images.length > 0) {
            await prisma.image.deleteMany({
               where: { produkId: id },
            });
         }

         // Hapus produk
         await prisma.produk.delete({
            where: { id },
         });
      });

      return {
         success: true,
         message: "Produk berhasil dihapus",
      };
   } catch (error) {
      console.error("Error deleting product:", error);
      return {
         success: false,
         message: "Terjadi kesalahan saat menghapus produk",
         error: error.message,
      };
   }
}
