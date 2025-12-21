"use client";
import { Button } from "@/components/ui/button";
import { InputText } from "@/components/input";
import { useEffect, useState } from "react";
import { useNavigate } from "@/hooks/use-navigate";
import { toastAlert } from "@/lib/utils";
import { Loader2, Plus, Trash2, Search } from "lucide-react";
import { LoaderSpinner } from "@/components/loader";
import { action } from "./action";

export default function FormPenjualan({
   produkList = [],
   data: transaksiData,
}) {
   // Mode edit jika ada data
   const isEditMode = !!transaksiData?.id;

   const [form, setForm] = useState({
      id: "",
      pelanggan: "",
      tipe: "Penjualan",
      diskon: 0,
      items: [],
   });

   const [errors, setErrors] = useState({});
   const [loading, setLoading] = useState(false);
   const [canceling, setCanceling] = useState(false);
   const [searchProduk, setSearchProduk] = useState("");
   const [filteredProduk, setFilteredProduk] = useState([]);
   const navigate = useNavigate();

   // Load data transaksi jika mode edit
   useEffect(() => {
      if (isEditMode && transaksiData) {
         // Format items untuk edit
         const formattedItems =
            transaksiData.items?.map((item) => ({
               produkId: item.produkId || item.produk?.id,
               kode: item.produk?.kode || item.kode,
               nama: item.produk?.nama || item.nama,
               harga: item.harga,
               kuantitas: item.kuantitas,
               subtotal: item.subtotal,
               maxStock: item.produk?.stock || 999, // Default stock tinggi untuk edit
            })) || [];

         setForm({
            id: transaksiData.id || "",
            pelanggan: transaksiData.pelangan || "",
            tipe: transaksiData.tipe || "Penjualan",
            diskon: transaksiData.diskon || 0,
            items: formattedItems,
         });
      }
   }, [transaksiData, isEditMode]);

   // Hitung total, diskon, dan grandTotal
   const subtotal = form.items.reduce(
      (sum, item) => sum + (item.subtotal || 0),
      0
   );
   const diskonAmount = (subtotal * (form.diskon || 0)) / 100;
   const grandTotal = subtotal - diskonAmount;

   // Filter produk berdasarkan pencarian
   useEffect(() => {
      if (!searchProduk) {
         setFilteredProduk(produkList.slice(0, 10));
         return;
      }

      const filtered = produkList
         .filter(
            (produk) =>
               produk.nama.toLowerCase().includes(searchProduk.toLowerCase()) ||
               produk.kode.toLowerCase().includes(searchProduk.toLowerCase())
         )
         .slice(0, 10);

      setFilteredProduk(filtered);
   }, [searchProduk, produkList]);

   // Tambah item produk
   const handleAddItem = (produk) => {
      if (!produk || produk.stock <= 0) {
         toastAlert("error", "Produk tidak tersedia atau stok habis");
         return;
      }

      // Cek apakah produk sudah ada di items untuk mode edit
      if (isEditMode) {
         // Cari produk yang sudah ada di transaksi asli
         const existingInTransaction = form.items.find(
            (item) => item.produkId === produk.id
         );

         if (existingInTransaction) {
            // Update kuantitas
            handleUpdateQuantity(
               form.items.findIndex((item) => item.produkId === produk.id),
               existingInTransaction.kuantitas + 1
            );
            return;
         }
      }

      setForm((prev) => {
         const existingItemIndex = prev.items.findIndex(
            (item) => item.produkId === produk.id
         );

         if (existingItemIndex >= 0) {
            // Update kuantitas jika sudah ada
            const updatedItems = [...prev.items];
            const item = updatedItems[existingItemIndex];

            if (item.kuantitas >= produk.stock) {
               toastAlert(
                  "error",
                  `Stok produk ${produk.nama} hanya tersisa ${produk.stock}`
               );
               return prev;
            }

            item.kuantitas += 1;
            item.subtotal = item.kuantitas * item.harga;

            return {
               ...prev,
               items: updatedItems,
            };
         } else {
            // Tambah item baru
            const newItem = {
               produkId: produk.id,
               kode: produk.kode,
               nama: produk.nama,
               harga: produk.harga,
               kuantitas: 1,
               subtotal: produk.harga,
               maxStock: produk.stock,
            };

            return {
               ...prev,
               items: [...prev.items, newItem],
            };
         }
      });

      setSearchProduk("");
   };

   // Update kuantitas item
   const handleUpdateQuantity = (index, newQuantity) => {
      if (newQuantity < 1) {
         // Jika quantity 0, hapus item
         handleRemoveItem(index);
         return;
      }

      setForm((prev) => {
         const updatedItems = [...prev.items];
         const item = updatedItems[index];

         if (newQuantity > item.maxStock && !isEditMode) {
            // Untuk edit mode, tidak perlu cek stock
            toastAlert(
               "error",
               `Stok produk ${item.nama} hanya tersisa ${item.maxStock}`
            );
            return prev;
         }

         item.kuantitas = newQuantity;
         item.subtotal = newQuantity * item.harga;
         updatedItems[index] = item;

         return {
            ...prev,
            items: updatedItems,
         };
      });
   };

   // Hapus item
   const handleRemoveItem = (index) => {
      setForm((prev) => ({
         ...prev,
         items: prev.items.filter((_, i) => i !== index),
      }));
   };

   // Handle cancel
   const handleCancel = () => {
      setCanceling(true);
      navigate("/penjualan");
   };

   // Handle submit
   async function handleSubmit(e) {
      e.preventDefault();

      if (form.items.length === 0) {
         toastAlert("error", "Tambahkan minimal satu item produk");
         return;
      }

      setLoading(true);

      try {
         // Format data untuk dikirim ke server
         const formData = {
            ...form,
            total: subtotal,
            grandTotal: grandTotal,
            diskon: form.diskon || 0,
            items: form.items.map((item) => ({
               produkId: item.produkId,
               kuantitas: item.kuantitas,
               harga: item.harga,
               subtotal: item.subtotal,
            })),
         };

         console.log("Submitting data:", formData);

         const result = await action(formData);

         if (result.success) {
            toastAlert(
               "success",
               `Transaksi berhasil ${isEditMode ? "diupdate" : "disimpan"}.`
            );
            navigate("/penjualan");
         } else {
            setErrors(result.errors || {});
            toastAlert(
               "error",
               `Transaksi gagal ${isEditMode ? "diupdate" : "disimpan"}.`
            );
            console.log("Errors:", result.errors);
         }
      } catch (error) {
         console.error("Gagal:", error);
         toastAlert("error", "Terjadi kesalahan saat menyimpan transaksi.");
      } finally {
         setLoading(false);
      }
   }

   return (
      <form onSubmit={handleSubmit} className="space-y-6 relative">
         <LoaderSpinner show={loading} />

         {/* Header untuk edit mode */}
         {isEditMode && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
               <div className="flex items-center">
                  <div className="flex-1">
                     <h3 className="font-semibold text-blue-900">
                        Edit Transaksi
                     </h3>
                     <p className="text-sm text-blue-700">
                        Invoice: {transaksiData?.invoice || "N/A"} • Tanggal:{" "}
                        {new Date(transaksiData?.createdAt).toLocaleDateString(
                           "id-ID"
                        )}
                     </p>
                  </div>
                  <div className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                     Mode Edit
                  </div>
               </div>
            </div>
         )}

         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Kolom kiri: Input pelanggan dan pencarian produk */}
            <div className="lg:col-span-1 space-y-6">
               <div className="bg-white p-4 rounded-lg shadow space-y-4">
                  <h3 className="font-semibold text-lg">Informasi Transaksi</h3>

                  {/* Input hidden untuk ID di mode edit */}
                  {isEditMode && (
                     <input type="hidden" name="id" value={form.id} />
                  )}

                  <InputText
                     label="Nama Pelanggan"
                     name="pelanggan"
                     value={form.pelanggan}
                     setValue={setForm}
                     errors={errors}
                  />

                  <InputText
                     label="Diskon (%)"
                     name="diskon"
                     type="number"
                     min="0"
                     max="100"
                     value={form.diskon}
                     setValue={setForm}
                     errors={errors}
                  />
               </div>

               <div className="bg-white p-4 rounded-lg shadow space-y-4">
                  <h3 className="font-semibold text-lg">Tambah Produk</h3>

                  <div className="relative">
                     <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                     <input
                        type="text"
                        placeholder="Cari produk (nama atau kode)..."
                        className="w-full pl-10 p-2 border rounded"
                        value={searchProduk}
                        onChange={(e) => setSearchProduk(e.target.value)}
                     />
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto">
                     {filteredProduk.map((produk) => (
                        <div
                           key={produk.id}
                           className="flex items-center justify-between p-2 border rounded hover:bg-gray-50 cursor-pointer"
                           onClick={() => handleAddItem(produk)}
                        >
                           <div>
                              <div className="font-medium">{produk.nama}</div>
                              <div className="text-sm text-gray-500">
                                 {produk.kode} • Stok: {produk.stock} • Rp{" "}
                                 {produk.harga.toLocaleString()}
                              </div>
                           </div>
                           <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                 e.stopPropagation();
                                 handleAddItem(produk);
                              }}
                           >
                              <Plus className="h-4 w-4" />
                           </Button>
                        </div>
                     ))}

                     {filteredProduk.length === 0 && (
                        <div className="text-center text-gray-500 py-4">
                           {searchProduk
                              ? "Produk tidak ditemukan"
                              : "Tidak ada produk"}
                        </div>
                     )}
                  </div>
               </div>
            </div>

            {/* Kolom kanan: Daftar item dan ringkasan */}
            <div className="lg:col-span-2 space-y-6">
               <div className="bg-white p-4 rounded-lg shadow">
                  <div className="flex justify-between items-center mb-4">
                     <h3 className="font-semibold text-lg">Daftar Produk</h3>
                     {form.items.length > 0 && (
                        <span className="text-sm text-gray-500">
                           {form.items.length} item(s)
                        </span>
                     )}
                  </div>

                  {form.items.length === 0 ? (
                     <div className="text-center text-gray-500 py-8">
                        <div className="mb-2">
                           <Search className="h-12 w-12 text-gray-300 mx-auto" />
                        </div>
                        <p>Belum ada produk ditambahkan</p>
                        <p className="text-sm text-gray-400 mt-1">
                           Cari dan tambahkan produk dari kolom sebelah kiri
                        </p>
                     </div>
                  ) : (
                     <div className="space-y-2">
                        {form.items.map((item, index) => (
                           <div
                              key={`${item.produkId}-${index}`}
                              className="flex items-center justify-between p-3 border rounded hover:bg-gray-50 transition-colors"
                           >
                              <div className="flex-1">
                                 <div className="font-medium">{item.nama}</div>
                                 <div className="text-sm text-gray-500">
                                    {item.kode} • Rp{" "}
                                    {item.harga.toLocaleString()}/item
                                 </div>
                                 {isEditMode && item.maxStock === 999 && (
                                    <div className="text-xs text-blue-500 mt-1">
                                       * Stok tidak diperiksa dalam mode edit
                                    </div>
                                 )}
                              </div>

                              <div className="flex items-center gap-4">
                                 <div className="flex items-center gap-2">
                                    <Button
                                       type="button"
                                       size="sm"
                                       variant="outline"
                                       className="h-8 w-8 p-0"
                                       onClick={() =>
                                          handleUpdateQuantity(
                                             index,
                                             item.kuantitas - 1
                                          )
                                       }
                                       disabled={item.kuantitas <= 1}
                                    >
                                       -
                                    </Button>
                                    <input
                                       type="number"
                                       min="1"
                                       max={isEditMode ? 9999 : item.maxStock}
                                       value={item.kuantitas}
                                       onChange={(e) =>
                                          handleUpdateQuantity(
                                             index,
                                             parseInt(e.target.value) || 1
                                          )
                                       }
                                       className="w-16 text-center p-1 border rounded"
                                    />
                                    <Button
                                       type="button"
                                       size="sm"
                                       variant="outline"
                                       className="h-8 w-8 p-0"
                                       onClick={() =>
                                          handleUpdateQuantity(
                                             index,
                                             item.kuantitas + 1
                                          )
                                       }
                                       disabled={
                                          !isEditMode &&
                                          item.kuantitas >= item.maxStock
                                       }
                                    >
                                       +
                                    </Button>
                                 </div>

                                 <div className="text-right min-w-24">
                                    <div className="font-semibold">
                                       Rp {item.subtotal.toLocaleString()}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                       {item.kuantitas} × Rp{" "}
                                       {item.harga.toLocaleString()}
                                    </div>
                                 </div>

                                 <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => handleRemoveItem(index)}
                                 >
                                    <Trash2 className="h-4 w-4" />
                                 </Button>
                              </div>
                           </div>
                        ))}
                     </div>
                  )}
               </div>

               <div className="bg-white p-4 rounded-lg shadow">
                  <h3 className="font-semibold text-lg mb-4">
                     Ringkasan Transaksi
                  </h3>

                  <div className="space-y-3">
                     <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="font-medium">
                           Rp {subtotal.toLocaleString()}
                        </span>
                     </div>

                     {form.diskon > 0 && (
                        <div className="flex justify-between text-sm">
                           <span className="text-gray-600">
                              Diskon ({form.diskon}%)
                           </span>
                           <span className="text-red-600">
                              - Rp {diskonAmount.toLocaleString()}
                           </span>
                        </div>
                     )}

                     <div className="flex justify-between border-t pt-3 text-lg font-bold">
                        <span>Total Pembayaran</span>
                        <span className="text-green-600">
                           Rp {grandTotal.toLocaleString()}
                        </span>
                     </div>

                     {isEditMode && transaksiData && (
                        <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
                           <div className="text-sm text-gray-500 space-y-1">
                              <div className="flex justify-between">
                                 <span>Total Sebelumnya:</span>
                                 <span className="line-through">
                                    Rp{" "}
                                    {transaksiData.grandTotal?.toLocaleString()}
                                 </span>
                              </div>
                              <div className="flex justify-between">
                                 <span>Selisih:</span>
                                 <span
                                    className={`font-medium ${
                                       grandTotal > transaksiData.grandTotal
                                          ? "text-green-600"
                                          : grandTotal <
                                            transaksiData.grandTotal
                                          ? "text-red-600"
                                          : "text-gray-600"
                                    }`}
                                 >
                                    {grandTotal > transaksiData.grandTotal
                                       ? "+"
                                       : ""}
                                    Rp{" "}
                                    {(
                                       grandTotal - transaksiData.grandTotal
                                    ).toLocaleString()}
                                 </span>
                              </div>
                           </div>
                        </div>
                     )}
                  </div>

                  <div className="flex justify-end gap-2 mt-6">
                     <Button
                        type="button"
                        variant="outline"
                        disabled={canceling}
                        onClick={handleCancel}
                     >
                        {canceling && (
                           <Loader2 className="size-3 animate-spin mr-2" />
                        )}
                        Batal
                     </Button>
                     <Button
                        type="submit"
                        disabled={loading || form.items.length === 0}
                        className={`${
                           isEditMode
                              ? "bg-blue-600 hover:bg-blue-700"
                              : "bg-green-600 hover:bg-green-700"
                        }`}
                     >
                        {loading ? (
                           <>
                              <Loader2 className="size-3 animate-spin mr-2" />
                              {isEditMode ? "Mengupdate..." : "Menyimpan..."}
                           </>
                        ) : isEditMode ? (
                           "Update Transaksi"
                        ) : (
                           "Simpan Transaksi"
                        )}
                     </Button>
                  </div>
               </div>
            </div>
         </div>
      </form>
   );
}
