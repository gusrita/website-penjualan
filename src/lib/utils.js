import { clsx } from "clsx";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import prisma from "./prisma";

export function cn(...inputs) {
   return twMerge(clsx(inputs));
}

export function generateKodeProduk(length = 6) {
   const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
   let result = "";

   for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
   }

   return `PRD-${result}`;
}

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

export function toastAlert(status = "success", message) {
   const defaultMessage = status === "success" ? "Berhasil" : "Gagal";
   toast[status](message || defaultMessage);
}

export function slugify(text) {
   return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-") // ganti spasi dengan dash
      .replace(/[^a-z0-9-]/g, "") // hapus karakter asing
      .replace(/-+/g, "-") // hilangkan dash dobel
      .replace(/^-+|-+$/g, ""); // trim dash di awal/akhir
}

// lib/utils.js
export function formatCurrency(amount) {
   return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
   }).format(amount);
}

export function formatDate(date, format = "default") {
   if (!date) return "-";

   const d = new Date(date);

   if (format === "short") {
      return d.toLocaleDateString("id-ID", {
         day: "2-digit",
         month: "short",
         year: "numeric",
         hour: "2-digit",
         minute: "2-digit",
      });
   }

   return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
   });
}
