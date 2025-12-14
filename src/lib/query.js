"use server";
import prisma from "./prisma";
import { slugify } from "./utils";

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
   const validSortFields = ["createdAt", "updatedAt", "nama", "view"];
   const orderField = validSortFields.includes(sortBy) ? sortBy : "createdAt";
   const orderDirection = sortOrder.toLowerCase() === "asc" ? "asc" : "desc";

   const [data, total] = await prisma.$transaction([
      prisma.produk.findMany({
         take: limit,
         skip: skip,
         where: where,
         include: {
            kategori: { select: { nama: true, slug: true } },
            images: { select: { imageUrl: true } },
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
export async function getProdukById(id) {
   const data = await prisma.produk.findUnique({
      where: { id },
      include: {
         kategori: { select: { nama: true, slug: true } },
         satuan: { select: { nama: true, id: true } },
         images: { select: { imageUrl: true, fileId: true } },
      },
   });

   return data;
}

export async function getMostPopuler() {
   const mostPopularProducts = await prisma.detailTransaksi.groupBy({
      by: ["produkId"],
      _sum: {
         kuantitas: true,
      },
      orderBy: {
         _sum: {
            kuantitas: "desc",
         },
      },
      take: 10,
      where: {
         produkId: {
            not: null,
         },
      },
   });

   const produkIds = mostPopularProducts.map((p) => p?.produkId);

   const products = await prisma.produk.findMany({
      where: {
         id: { in: produkIds },
      },
      include: {
         images: true,
         kategori: true,
      },
   });

   return { data: products };
}

export async function getCategories({
   sortBy = "nama",
   sortOrder = "asc",
   limit,
   page,
   search,
   includeProduk = false,
}) {
   // Validasi dan mapping field untuk orderBy
   const validSortFields = ["nama", "createdAt", "updatedAt", "produkCount"];
   const orderField = validSortFields.includes(sortBy) ? sortBy : "nama";
   const orderDirection = sortOrder.toLowerCase() === "asc" ? "asc" : "desc";

   // Buat kondisi where untuk search
   const where = search
      ? {
           OR: [
              { nama: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
              { deskripsi: { contains: search, mode: "insensitive" } },
           ],
        }
      : {};

   // Konfigurasi select
   const selectConfig = {
      id: true,
      nama: true,
      slug: true,
      deskripsi: true,
      createdAt: true,
      updatedAt: true,
      _count: {
         select: {
            produk: true,
         },
      },
   };

   // Jika ingin include produk detail
   if (includeProduk) {
      selectConfig.produk = {
         select: {
            id: true,
            nama: true,
            slug: true,
            images: {
               select: {
                  imageUrl: true,
               },
               take: 1,
            },
         },
         take: 5,
      };
   }

   // Jika ada pagination
   if (limit && page) {
      const skip = (page - 1) * limit;

      const [data, total] = await prisma.$transaction([
         prisma.kategori.findMany({
            take: limit,
            skip: skip,
            where: where,
            select: selectConfig,
            orderBy:
               orderField === "produkCount"
                  ? {
                       produk: {
                          _count: orderDirection,
                       },
                    }
                  : {
                       [orderField]: orderDirection,
                    },
         }),
         prisma.kategori.count({ where: where }),
      ]);

      // Jika sorting by produkCount, sort manual
      let sortedData = data;
      if (orderField === "produkCount") {
         sortedData = data.sort((a, b) => {
            const countA = a._count.produk;
            const countB = b._count.produk;
            return orderDirection === "asc" ? countA - countB : countB - countA;
         });
      }

      return {
         data: sortedData,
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
         },
      };
   }

   // Jika tanpa pagination
   const data = await prisma.kategori.findMany({
      where: where,
      select: selectConfig,
      orderBy:
         orderField === "produkCount"
            ? {
                 produk: {
                    _count: orderDirection,
                 },
              }
            : {
                 [orderField]: orderDirection,
              },
   });

   // Jika sorting by produkCount, sort manual
   if (orderField === "produkCount") {
      const sortedData = data.sort((a, b) => {
         const countA = a._count.produk;
         const countB = b._count.produk;
         return orderDirection === "asc" ? countA - countB : countB - countA;
      });

      return {
         data: sortedData,
         meta: {
            total: data.length,
            sortBy: orderField,
            sortOrder: orderDirection,
            search: search || null,
         },
      };
   }

   return {
      data: data,
      meta: {
         total: data.length,
         sortBy: orderField,
         sortOrder: orderDirection,
         search: search || null,
      },
   };
}
export async function getSatuan() {
   const data = await prisma.satuan.findMany({});
   return { data };
}

export async function createCategory(value) {
   return await prisma.kategori.create({
      data: { nama: value, slug: slugify(value) },
      select: {
         id: true,
         nama: true,
         slug: true,
      },
   });
}
export async function createSatuan(value) {
   return await prisma.satuan.create({
      data: { nama: value },
      select: {
         id: true,
         nama: true,
      },
   });
}
