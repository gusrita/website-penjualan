"use server";
import prisma from "@/lib/prisma";

export async function cancelTransaksi(id, status = "dibatalkan") {
   try {
      // Cari transaksi
      const transaksi = await prisma.transaksi.findUnique({
         where: { id },
         include: {
            items: true,
         },
      });

      if (!transaksi) {
         return {
            success: false,
            message: "Transaksi tidak ditemukan",
         };
      }

      // Mulai transaksi database
      await prisma.$transaction(async (prisma) => {
         if (status === "dibatalkan") {
            // Kembalikan stock produk jika transaksi dibatalkan
            for (const item of transaksi.items) {
               if (item.produkId) {
                  await prisma.produk.update({
                     where: { id: item.produkId },
                     data: {
                        stock: {
                           increment: item.kuantitas,
                        },
                     },
                  });
               }
            }
         } else if (status === "selesai") {
            // Kurangi stock produk jika transaksi dikembalikan ke selesai
            for (const item of transaksi.items) {
               if (item.produkId) {
                  await prisma.produk.update({
                     where: { id: item.produkId },
                     data: {
                        stock: {
                           decrement: item.kuantitas,
                        },
                     },
                  });
               }
            }
         }

         // Update status transaksi
         await prisma.transaksi.update({
            where: { id },
            data: {
               status: status,
               updatedAt: new Date(),
               // Tambahkan keterangan pembatalan
               ...(status === "dibatalkan" && {
                  keterangan: `Transaksi dibatalkan pada ${new Date().toLocaleString(
                     "id-ID"
                  )}`,
               }),
            },
         });
      });

      return {
         success: true,
         message:
            status === "dibatalkan"
               ? "Transaksi berhasil dibatalkan"
               : "Transaksi berhasil dikembalikan",
      };
   } catch (error) {
      console.error("Error canceling transaction:", error);
      return {
         success: false,
         message: "Terjadi kesalahan saat membatalkan transaksi",
      };
   }
}
