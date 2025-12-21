"use server";
import prisma from "./prisma";
import { slugify } from "./utils";

// ==================== PRODUK QUERIES ====================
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

export async function getLowStockProducts(threshold = 10) {
   const products = await prisma.produk.findMany({
      where: {
         stock: {
            lte: threshold,
         },
      },
      include: {
         kategori: { select: { nama: true } },
         images: { select: { imageUrl: true }, take: 1 },
      },
      orderBy: {
         stock: "asc",
      },
   });

   return products;
}

// ==================== KATEGORI QUERIES ====================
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

// ==================== SATUAN QUERIES ====================
export async function getSatuan() {
   const data = await prisma.satuan.findMany({});
   return { data };
}

// ==================== TRANSAKSI QUERIES ====================
export async function getTransaksi({
   search,
   limit = 10,
   startDate,
   endDate,
   tipe,
   status, // tambahkan filter status
   page = 1,
   sortBy = "createdAt",
   sortOrder = "desc",
}) {
   const skip = (page - 1) * limit;

   const where = {
      AND: [
         // Filter pencarian
         search
            ? {
                 OR: [
                    { invoice: { contains: search, mode: "insensitive" } },
                    { pelangan: { contains: search, mode: "insensitive" } },
                 ],
              }
            : {},

         // Filter tipe pembayaran
         tipe ? { tipe } : {},

         // Filter status
         status ? { status } : {},

         // Filter tanggal
         startDate || endDate
            ? {
                 createdAt: {
                    ...(startDate && { gte: new Date(startDate) }),
                    ...(endDate && { lte: new Date(endDate) }),
                 },
              }
            : {},
      ],
   };
   // Validasi sort field
   const validSortFields = ["createdAt", "updatedAt", "invoice", "grandTotal"];
   const orderField = validSortFields.includes(sortBy) ? sortBy : "createdAt";
   const orderDirection = sortOrder.toLowerCase() === "asc" ? "asc" : "desc";

   const [data, total] = await prisma.$transaction([
      prisma.transaksi.findMany({
         take: limit,
         skip: skip,
         where: where,
         include: {
            items: {
               include: {
                  produk: {
                     select: {
                        id: true,
                        kode: true,
                        nama: true,
                        images: {
                           select: {
                              imageUrl: true,
                           },
                           take: 1,
                        },
                     },
                  },
               },
            },
         },
         orderBy: {
            [orderField]: orderDirection,
         },
      }),
      prisma.transaksi.count({ where: where }),
   ]);

   // Format data untuk response
   const formattedData = data.map((transaksi) => ({
      ...transaksi,
      itemsCount: transaksi.items.length,
      // Total items quantity
      totalItems: transaksi.items.reduce(
         (sum, item) => sum + item.kuantitas,
         0
      ),
   }));

   return {
      data: formattedData,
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
         tipe: tipe || null,
         startDate: startDate || null,
         endDate: endDate || null,
      },
   };
}

export async function getTransaksiById(id) {
   const data = await prisma.transaksi.findUnique({
      where: { id },
      include: {
         items: {
            include: {
               produk: {
                  include: {
                     kategori: { select: { nama: true, slug: true } },
                     satuan: { select: { nama: true } },
                     images: { select: { imageUrl: true } },
                  },
               },
            },
         },
      },
   });

   return data;
}

// ==================== STATISTIK & LAPORAN ====================
export async function getSalesStats({
   period = "day", // day, week, month, year
   startDate,
   endDate,
}) {
   let dateFormat = "%Y-%m-%d";
   let groupBy = ["day", "date"];

   switch (period) {
      case "month":
         dateFormat = "%Y-%m";
         groupBy = ["month"];
         break;
      case "year":
         dateFormat = "%Y";
         groupBy = ["year"];
         break;
   }

   const dateFilter = {};
   if (startDate) dateFilter.gte = new Date(startDate);
   if (endDate) dateFilter.lte = new Date(endDate);

   // Statistik berdasarkan periode
   const statsByPeriod = await prisma.$queryRaw`
      SELECT 
         DATE_FORMAT(createdAt, ${dateFormat}) as period,
         COUNT(*) as transactionCount,
         SUM(grandTotal) as totalRevenue,
         SUM(total) as totalAmount,
         SUM(diskon) as totalDiscount
      FROM Transaksi
      ${
         dateFilter.gte || dateFilter.lte
            ? prisma.sql`WHERE createdAt BETWEEN ${dateFilter.gte} AND ${dateFilter.lte}`
            : prisma.sql``
      }
      GROUP BY DATE_FORMAT(createdAt, ${dateFormat})
      ORDER BY period DESC
   `;

   // Total keseluruhan
   const totalStats = await prisma.transaksi.aggregate({
      where:
         dateFilter.gte || dateFilter.lte
            ? {
                 createdAt: dateFilter,
              }
            : {},
      _count: { id: true },
      _sum: {
         grandTotal: true,
         total: true,
         diskon: true,
      },
      _avg: {
         grandTotal: true,
      },
   });

   // Produk terlaris
   const topProducts = await prisma.detailTransaksi.groupBy({
      by: ["produkId"],
      where:
         dateFilter.gte || dateFilter.lte
            ? {
                 transaksi: {
                    createdAt: dateFilter,
                 },
              }
            : {},
      _sum: {
         kuantitas: true,
         subtotal: true,
      },
      _count: {
         transaksiId: true,
      },
      orderBy: {
         _sum: {
            kuantitas: "desc",
         },
      },
      take: 10,
   });

   // Ambil detail produk untuk top products
   const productIds = topProducts.map((item) => item.produkId);
   const products = await prisma.produk.findMany({
      where: {
         id: { in: productIds },
      },
      select: {
         id: true,
         nama: true,
         kode: true,
      },
   });

   const topProductsWithDetails = topProducts.map((item) => {
      const product = products.find((p) => p.id === item.produkId);
      return {
         ...item,
         product: product || null,
      };
   });

   return {
      periodStats: statsByPeriod,
      totalStats: {
         totalTransactions: totalStats._count.id || 0,
         totalRevenue: totalStats._sum.grandTotal || 0,
         totalAmount: totalStats._sum.total || 0,
         totalDiscount: totalStats._sum.diskon || 0,
         averageTransaction: totalStats._avg.grandTotal || 0,
      },
      topProducts: topProductsWithDetails,
   };
}

export async function getDailySalesReport(date) {
   const targetDate = date ? new Date(date) : new Date();
   const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
   const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

   const transactions = await prisma.transaksi.findMany({
      where: {
         createdAt: {
            gte: startOfDay,
            lte: endOfDay,
         },
      },
      include: {
         items: {
            include: {
               produk: {
                  select: {
                     nama: true,
                     kode: true,
                  },
               },
            },
         },
      },
      orderBy: {
         createdAt: "desc",
      },
   });

   // Hitung summary
   const summary = transactions.reduce(
      (acc, transaksi) => {
         acc.totalTransactions++;
         acc.totalRevenue += transaksi.grandTotal;
         acc.totalAmount += transaksi.total;
         acc.totalDiscount += transaksi.diskon;
         acc.totalItems += transaksi.items.reduce(
            (sum, item) => sum + item.kuantitas,
            0
         );
         return acc;
      },
      {
         totalTransactions: 0,
         totalRevenue: 0,
         totalAmount: 0,
         totalDiscount: 0,
         totalItems: 0,
      }
   );

   return {
      date: startOfDay.toISOString().split("T")[0],
      transactions,
      summary,
   };
}

export async function getFrequentlyBoughtTogether(produkId, limit = 5) {
   // Cari transaksi yang mengandung produk ini
   const transactionsWithProduct = await prisma.detailTransaksi.findMany({
      where: {
         produkId,
      },
      select: {
         transaksiId: true,
      },
   });

   const transactionIds = transactionsWithProduct.map(
      (item) => item.transaksiId
   );

   if (transactionIds.length === 0) {
      return [];
   }

   // Cari produk lain yang sering dibeli dalam transaksi yang sama
   const relatedProducts = await prisma.detailTransaksi.groupBy({
      by: ["produkId"],
      where: {
         transaksiId: { in: transactionIds },
         produkId: { not: produkId },
      },
      _count: {
         transaksiId: true,
      },
      _sum: {
         kuantitas: true,
      },
      orderBy: {
         _count: {
            transaksiId: "desc",
         },
      },
      take: limit,
   });

   // Ambil detail produk
   const productIds = relatedProducts.map((item) => item.produkId);
   const products = await prisma.produk.findMany({
      where: {
         id: { in: productIds },
      },
      select: {
         id: true,
         nama: true,
         kode: true,
         harga: true,
         images: {
            select: {
               imageUrl: true,
            },
            take: 1,
         },
      },
   });

   return relatedProducts.map((item) => {
      const product = products.find((p) => p.id === item.produkId);
      return {
         ...item,
         product: product || null,
         frequency: item._count.transaksiId,
         totalQuantity: item._sum.kuantitas,
      };
   });
}

export async function getDashboardSummary() {
   const today = new Date();
   const startOfToday = new Date(today.setHours(0, 0, 0, 0));
   const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
   const startOfYear = new Date(today.getFullYear(), 0, 1);

   // Hitung dalam paralel
   const [
      todaySales,
      monthSales,
      yearSales,
      totalProducts,
      lowStockCount,
      recentTransactions,
      topCategories,
   ] = await Promise.all([
      // Penjualan hari ini
      prisma.transaksi.aggregate({
         where: {
            createdAt: { gte: startOfToday },
         },
         _count: { id: true },
         _sum: { grandTotal: true },
      }),

      // Penjualan bulan ini
      prisma.transaksi.aggregate({
         where: {
            createdAt: { gte: startOfMonth },
         },
         _count: { id: true },
         _sum: { grandTotal: true },
      }),

      // Penjualan tahun ini
      prisma.transaksi.aggregate({
         where: {
            createdAt: { gte: startOfYear },
         },
         _count: { id: true },
         _sum: { grandTotal: true },
      }),

      // Total produk
      prisma.produk.count(),

      // Produk dengan stock rendah
      prisma.produk.count({
         where: { stock: { lte: 10 } },
      }),

      // Transaksi terbaru
      prisma.transaksi.findMany({
         take: 5,
         orderBy: { createdAt: "desc" },
         include: {
            items: {
               take: 1,
               include: {
                  produk: {
                     select: {
                        nama: true,
                        kode: true,
                     },
                  },
               },
            },
         },
      }),

      // Kategori terlaris
      prisma.detailTransaksi
         .groupBy({
            by: ["produkId"],
            where: {
               transaksi: {
                  createdAt: { gte: startOfMonth },
               },
            },
            _sum: {
               subtotal: true,
               kuantitas: true,
            },
            orderBy: {
               _sum: {
                  subtotal: "desc",
               },
            },
            take: 5,
         })
         .then(async (results) => {
            const productIds = results.map((r) => r.produkId);
            const products = await prisma.produk.findMany({
               where: { id: { in: productIds } },
               include: {
                  kategori: true,
               },
            });

            // Group by kategori
            const categoryMap = new Map();
            results.forEach((item) => {
               const product = products.find((p) => p.id === item.produkId);
               if (product?.kategori) {
                  const catId = product.kategori.slug;
                  if (categoryMap.has(catId)) {
                     const existing = categoryMap.get(catId);
                     existing.total += item._sum.subtotal;
                     existing.quantity += item._sum.kuantitas;
                  } else {
                     categoryMap.set(catId, {
                        kategori: product.kategori,
                        total: item._sum.subtotal,
                        quantity: item._sum.kuantitas,
                     });
                  }
               }
            });

            return Array.from(categoryMap.values()).sort(
               (a, b) => b.total - a.total
            );
         }),
   ]);

   return {
      today: {
         transactions: todaySales._count.id,
         revenue: todaySales._sum.grandTotal,
      },
      month: {
         transactions: monthSales._count.id,
         revenue: monthSales._sum.grandTotal,
      },
      year: {
         transactions: yearSales._count.id,
         revenue: yearSales._sum.grandTotal,
      },
      products: {
         total: totalProducts,
         lowStock: lowStockCount,
      },
      recentTransactions,
      topCategories,
   };
}

// ==================== CREATE FUNCTIONS ====================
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

// ==================== UTILITY FUNCTIONS ====================
export async function generateInvoice() {
   const today = new Date();
   const year = today.getFullYear();
   const month = String(today.getMonth() + 1).padStart(2, "0");
   const day = String(today.getDate()).padStart(2, "0");

   // Cari transaksi hari ini
   const count = await prisma.transaksi.count({
      where: {
         createdAt: {
            gte: new Date(year, today.getMonth(), today.getDate()),
            lt: new Date(year, today.getMonth(), today.getDate() + 1),
         },
      },
   });

   const sequence = String(count + 1).padStart(4, "0");
   return `INV-${year}${month}${day}-${sequence}`;
}

// Untuk kompatibilitas
export async function getAllProductsForSale() {
   return await prisma.produk.findMany({
      where: {
         stock: { gt: 0 },
      },
      select: {
         id: true,
         nama: true,
         kode: true,
         harga: true,
         stock: true,
         kategori: {
            select: {
               nama: true,
               slug: true,
            },
         },
         satuan: {
            select: {
               nama: true,
            },
         },
         images: {
            select: {
               imageUrl: true,
            },
            take: 1,
         },
      },
      orderBy: {
         nama: "asc",
      },
   });
}
