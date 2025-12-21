"use server";

import prisma from "@/lib/prisma";
import { generateInvoice } from "@/lib/utils";

export async function getProduk() {
   return await prisma.produk.findMany();
}

export async function action(formData) {
   try {
      // Validasi
      if (!formData.items || formData.items.length === 0) {
         return {
            success: false,
            errors: { general: "Minimal satu item produk harus ditambahkan" },
         };
      }

      const isEditMode = !!formData.id;

      // Mulai transaksi database
      const transaction = await prisma.$transaction(async (prisma) => {
         if (isEditMode) {
            // MODE EDIT
            // 1. Hapus detail transaksi lama
            await prisma.detailTransaksi.deleteMany({
               where: { transaksiId: formData.id },
            });

            // 2. Update transaksi utama
            const updatedTransaksi = await prisma.transaksi.update({
               where: { id: formData.id },
               data: {
                  pelangan: formData.pelanggan || null,
                  tipe: formData.tipe,
                  total: formData.total,
                  diskon: Number(formData.diskon) || 0,
                  grandTotal: formData.grandTotal,
                  updatedAt: new Date(),
               },
            });

            // 3. Buat detail transaksi baru
            for (const item of formData.items) {
               await prisma.detailTransaksi.create({
                  data: {
                     transaksiId: formData.id,
                     produkId: item.produkId,
                     kuantitas: item.kuantitas,
                     harga: item.harga,
                     subtotal: item.subtotal,
                  },
               });
            }

            return updatedTransaksi;
         } else {
            // MODE CREATE
            // 1. Generate invoice number
            const invoice = await generateInvoice();

            // 2. Buat transaksi utama
            const transaksi = await prisma.transaksi.create({
               data: {
                  invoice,
                  pelangan: formData.pelanggan || null,
                  tipe: formData.tipe,
                  total: formData.total,
                  diskon: Number(formData.diskon) || 0,
                  grandTotal: formData.grandTotal,
               },
            });

            // 3. Buat detail transaksi dan update stock produk
            for (const item of formData.items) {
               // Buat detail transaksi
               await prisma.detailTransaksi.create({
                  data: {
                     transaksiId: transaksi.id,
                     produkId: item.produkId,
                     kuantitas: item.kuantitas,
                     harga: item.harga,
                     subtotal: item.subtotal,
                  },
               });

               // Update stock produk (HANYA di mode create)
               await prisma.produk.update({
                  where: { id: item.produkId },
                  data: {
                     stock: {
                        decrement: item.kuantitas,
                     },
                  },
               });
            }

            return transaksi;
         }
      });

      return {
         success: true,
         message: `Transaksi berhasil ${isEditMode ? "diupdate" : "disimpan"}`,
         data: transaction,
      };
   } catch (error) {
      console.error("Error saving transaction:", error);
      return {
         success: false,
         errors: { general: "Terjadi kesalahan saat menyimpan transaksi" },
      };
   }
}
