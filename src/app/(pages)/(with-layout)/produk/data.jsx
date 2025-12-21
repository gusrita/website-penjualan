"use client";
import EmptyData from "@/components/empty-data";
import { cn, formatCurrency } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { EditProduk } from "@/components/button/form-produk";
import { Trash2, Package, Tag, Layers, AlertCircle } from "lucide-react";
import { useState } from "react";
import { toastAlert } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { deleteProduk } from "./action";

export default function Data({ query }) {
   const { data = [], meta } = query;

   // Hitung statistik
   const totalProduk = data.length;
   const totalStok = data.reduce((sum, item) => sum + (item.stock || 0), 0);
   const totalNilai = data.reduce(
      (sum, item) => sum + (item.harga * item.stock || 0),
      0
   );

   return (
      <div className="space-y-4">
         {data?.length > 0 ? (
            <>
               {/* Header Stats */}
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-blue-900">
                              Total Produk
                           </p>
                           <p className="text-2xl font-bold text-blue-700 mt-1">
                              {totalProduk}
                           </p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-lg">
                           <Package className="h-6 w-6 text-blue-600" />
                        </div>
                     </div>
                  </div>
                  <div className="bg-green-50 border border-green-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-green-900">
                              Total Stok
                           </p>
                           <p className="text-2xl font-bold text-green-700 mt-1">
                              {totalStok} pcs
                           </p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-lg">
                           <Layers className="h-6 w-6 text-green-600" />
                        </div>
                     </div>
                  </div>
                  <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-purple-900">
                              Total Nilai Stok
                           </p>
                           <p className="text-2xl font-bold text-purple-700 mt-1">
                              {formatCurrency(totalNilai)}
                           </p>
                        </div>
                        <div className="p-3 bg-purple-100 rounded-lg">
                           <Tag className="h-6 w-6 text-purple-600" />
                        </div>
                     </div>
                  </div>
               </div>

               {/* Products Grid */}
               <div
                  className={cn(
                     "grid md:grid-cols-2 lg:grid-cols-3 gap-4",
                     data.length == 0 && "lg:grid-cols-1"
                  )}
               >
                  {data?.map((item, i) => (
                     <List data={item} key={i} />
                  ))}
               </div>
            </>
         ) : (
            <EmptyData
               title={`Data Produk ${
                  meta?.search ? `"${meta?.search}"` : ""
               } tidak ditemukan`}
               description="Belum ada produk yang terdaftar"
               icon={<Package className="h-12 w-12 text-gray-400" />}
            />
         )}
      </div>
   );
}

function List({ data }) {
   const [isDeleting, setIsDeleting] = useState(false);
   const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

   const handleDelete = async () => {
      // Cek apakah produk punya transaksi
      if (data._count?.detailTransaksi > 0) {
         toastAlert(
            "error",
            `Produk ${data.nama} tidak bisa dihapus karena memiliki ${data._count.detailTransaksi} transaksi`
         );
         return;
      }

      if (
         !confirm(
            `Apakah Anda yakin ingin menghapus produk "${data.nama}"? Tindakan ini tidak dapat dibatalkan!`
         )
      ) {
         return;
      }

      setIsDeleting(true);
      try {
         const result = await deleteProduk(data.id);

         if (result.success) {
            toastAlert("success", "Produk berhasil dihapus");
            // Refresh page
            window.location.reload();
         } else {
            toastAlert("error", result.message || "Gagal menghapus produk");
         }
      } catch (error) {
         console.error("Error deleting product:", error);
         toastAlert("error", "Terjadi kesalahan saat menghapus produk");
      } finally {
         setIsDeleting(false);
         setShowDeleteConfirm(false);
      }
   };

   return (
      <div className="flex flex-col bg-white rounded-lg shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden border border-gray-200 hover:border-gray-300">
         {/* Header with Kode */}
         <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
            <div className="flex justify-between items-center">
               <div className="flex items-center">
                  <Tag className="h-3 w-3 text-gray-400 mr-1" />
                  <span className="text-xs font-medium text-gray-600">
                     {data.kode}
                  </span>
               </div>
               <div className="flex items-center">
                  <span
                     className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        data.stock <= 5
                           ? "bg-red-100 text-red-800"
                           : data.stock <= 10
                           ? "bg-yellow-100 text-yellow-800"
                           : "bg-green-100 text-green-800"
                     }`}
                  >
                     Stok: {data.stock}
                  </span>
               </div>
            </div>
         </div>

         {/* Image Section */}
         <Link
            href={`/produk/${data.id}/preview`}
            className="relative h-48 w-full bg-gray-100 group"
         >
            {data.images?.[0] ? (
               <>
                  <Image
                     src={data.images[0]?.imageUrl || "/images/no-preview.jpg"}
                     alt={data.nama}
                     fill
                     loading="lazy"
                     className="object-cover group-hover:scale-105 transition-transform duration-300"
                     sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  />
                  {/* Overlay on hover */}
                  <div className="absolute inset-0  bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 flex items-center justify-center">
                     <span className="text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300  bg-opacity-50 px-3 py-1 rounded-full">
                        Lihat Detail
                     </span>
                  </div>
               </>
            ) : (
               <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                  <svg
                     className="w-16 h-16 text-gray-300"
                     fill="none"
                     stroke="currentColor"
                     viewBox="0 0 24 24"
                  >
                     <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                     />
                  </svg>
                  <span className="text-xs text-gray-400 mt-2">No Image</span>
               </div>
            )}
         </Link>

         {/* Content Section */}
         <div className="p-4 flex-1 flex flex-col">
            <div className="flex-1">
               <h3 className="font-semibold text-gray-900 line-clamp-2 mb-2 group">
                  {data.nama}
                  <span className="ml-2 text-xs font-normal text-gray-500">
                     • {data.kategori?.nama || "No Category"}
                  </span>
               </h3>

               {data.deskripsi && (
                  <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                     {data.deskripsi}
                  </p>
               )}

               {/* Price and Stock Info */}
               <div className="mb-4">
                  <div className="text-xl font-bold text-gray-900">
                     {formatCurrency(data.harga)}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                     <div className="flex items-center text-sm text-gray-500">
                        <Package className="h-3 w-3 mr-1" />
                        <span>Stok: {data.stock}</span>
                     </div>
                     <div className="text-sm text-gray-500">
                        {data.satuan?.nama || "Pcs"}
                     </div>
                  </div>
               </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between items-center pt-4 border-t border-gray-100">
               <div className="flex items-center">
                  <Link
                     href={`/produk/${data.id}/preview`}
                     className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                     Detail Produk →
                  </Link>
               </div>
               <div className="flex items-center space-x-2">
                  <EditProduk id={data.id} />

                  {showDeleteConfirm ? (
                     <div className="flex items-center space-x-2">
                        <Button
                           size="sm"
                           variant="outline"
                           onClick={() => setShowDeleteConfirm(false)}
                           disabled={isDeleting}
                        >
                           Batal
                        </Button>
                        <Button
                           size="sm"
                           variant="destructive"
                           onClick={handleDelete}
                           disabled={isDeleting}
                        >
                           {isDeleting ? (
                              <>
                                 <span className="animate-spin mr-1">⟳</span>
                                 Menghapus...
                              </>
                           ) : (
                              "Ya, Hapus"
                           )}
                        </Button>
                     </div>
                  ) : (
                     <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-800 hover:bg-red-50"
                        onClick={() => setShowDeleteConfirm(true)}
                        disabled={data._count?.detailTransaksi > 0}
                        title={
                           data._count?.detailTransaksi > 0
                              ? "Produk memiliki transaksi, tidak dapat dihapus"
                              : "Hapus produk"
                        }
                     >
                        {data._count?.detailTransaksi > 0 ? (
                           <AlertCircle className="h-4 w-4" />
                        ) : (
                           <Trash2 className="h-4 w-4" />
                        )}
                     </Button>
                  )}
               </div>
            </div>

            {/* Warning if product has transactions */}
            {data._count?.detailTransaksi > 0 && (
               <div className="mt-2 p-2 bg-yellow-50 border border-yellow-100 rounded text-xs text-yellow-700">
                  <div className="flex items-center">
                     <AlertCircle className="h-3 w-3 mr-1 flex-shrink-0" />
                     <span>
                        Produk ini memiliki {data._count.detailTransaksi}{" "}
                        transaksi
                     </span>
                  </div>
               </div>
            )}
         </div>
      </div>
   );
}
