"use client";
import EmptyData from "@/components/empty-data";
import { formatCurrency, formatDate } from "@/lib/utils";
import Link from "next/link";
import { EditPenjualan } from "@/components/button/form-penjualan";
import {
   ReceiptText,
   User,
   Calendar,
   Package,
   CreditCard,
   DollarSign,
   XCircle,
   AlertCircle,
   CheckCircle,
   RotateCcw,
   Download,
   FileText,
   Filter,
   Printer,
} from "lucide-react";
import { useState, useEffect } from "react";
import { toastAlert } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { cancelTransaksi } from "./action";
// Update import jsPDF
import jsPDF from "jspdf";

// Pastikan untuk import autoTable secara terpisah
import autoTable from "jspdf-autotable";

// Atau gunakan dynamic import untuk menghindari SSR issues
let jsPDFInstance;
let autoTableInstance;

if (typeof window !== "undefined") {
   import("jspdf").then((module) => {
      jsPDFInstance = module.default;
   });
   import("jspdf-autotable").then((module) => {
      autoTableInstance = module.default;
   });
}

// Filter modal component
const FilterModal = ({ isOpen, onClose, onApply, filters }) => {
   const [tempFilters, setTempFilters] = useState(filters);

   if (!isOpen) return null;

   return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
         <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-6">
               <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Filter Laporan
               </h3>

               <div className="space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tanggal Mulai
                     </label>
                     <input
                        type="date"
                        className="w-full p-2 border rounded"
                        value={tempFilters.startDate || ""}
                        onChange={(e) =>
                           setTempFilters({
                              ...tempFilters,
                              startDate: e.target.value,
                           })
                        }
                     />
                  </div>

                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tanggal Akhir
                     </label>
                     <input
                        type="date"
                        className="w-full p-2 border rounded"
                        value={tempFilters.endDate || ""}
                        onChange={(e) =>
                           setTempFilters({
                              ...tempFilters,
                              endDate: e.target.value,
                           })
                        }
                     />
                  </div>

                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">
                        Status
                     </label>
                     <select
                        className="w-full p-2 border rounded"
                        value={tempFilters.status || ""}
                        onChange={(e) =>
                           setTempFilters({
                              ...tempFilters,
                              status: e.target.value,
                           })
                        }
                     >
                        <option value="">Semua Status</option>
                        <option value="selesai">Selesai</option>
                        <option value="pending">Pending</option>
                        <option value="dibatalkan">Dibatalkan</option>
                     </select>
                  </div>

                  <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">
                        Tipe Pembayaran
                     </label>
                     <select
                        className="w-full p-2 border rounded"
                        value={tempFilters.tipe || ""}
                        onChange={(e) =>
                           setTempFilters({
                              ...tempFilters,
                              tipe: e.target.value,
                           })
                        }
                     >
                        <option value="">Semua Tipe</option>
                        <option value="cash">Cash</option>
                        <option value="credit">Credit</option>
                        <option value="transfer">Transfer</option>
                     </select>
                  </div>
               </div>

               <div className="flex justify-end gap-2 mt-6">
                  <Button variant="outline" onClick={onClose}>
                     Batal
                  </Button>
                  <Button
                     onClick={() => {
                        onApply(tempFilters);
                        onClose();
                     }}
                     className="bg-blue-600 hover:bg-blue-700"
                  >
                     Terapkan Filter
                  </Button>
               </div>
            </div>
         </div>
      </div>
   );
};

export default function Data({ query }) {
   const { data = [], meta } = query;
   const [showFilterModal, setShowFilterModal] = useState(false);
   const [filters, setFilters] = useState({
      startDate: "",
      endDate: "",
      status: "",
      tipe: "",
   });
   const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

   // Filter data based on current filters
   const filteredData = data.filter((item) => {
      if (filters.status && item.status !== filters.status) return false;
      if (filters.tipe && item.tipe !== filters.tipe) return false;

      if (filters.startDate || filters.endDate) {
         const itemDate = new Date(item.createdAt);
         const startDate = filters.startDate
            ? new Date(filters.startDate)
            : null;
         const endDate = filters.endDate ? new Date(filters.endDate) : null;

         if (startDate && itemDate < startDate) return false;
         if (endDate && itemDate > endDate) return false;
      }

      return true;
   });

   // Calculate statistics for filtered data
   const totalTransactions = filteredData.length;
   const totalRevenue = filteredData.reduce(
      (sum, item) => sum + (item.status === "dibatalkan" ? 0 : item.grandTotal),
      0
   );
   const totalItems = filteredData.reduce(
      (sum, item) =>
         sum + (item.status === "dibatalkan" ? 0 : item.totalItems || 0),
      0
   );
   const cancelledTransactions = filteredData.filter(
      (item) => item.status === "dibatalkan"
   ).length;

   // Function to generate PDF report
   const generatePDFReport = async (type = "summary") => {
      if (typeof window === "undefined") {
         toastAlert("error", "PDF generation hanya tersedia di browser");
         return;
      }

      setIsGeneratingPDF(true);
      try {
         // Dynamic import untuk menghindari SSR issues
         const { default: jsPDF } = await import("jspdf");
         const autoTable = await import("jspdf-autotable").then(
            (module) => module.default
         );

         const doc = new jsPDF("p", "mm", "a4");
         const pageWidth = doc.internal.pageSize.width;
         const pageHeight = doc.internal.pageSize.height;

         // Add header
         doc.setFontSize(20);
         doc.setFont("helvetica", "bold");
         doc.text("LAPORAN TRANSAKSI", pageWidth / 2, 20, { align: "center" });

         doc.setFontSize(12);
         doc.setFont("helvetica", "normal");
         doc.text(
            `Periode: ${formatDate(new Date().toISOString(), "short")}`,
            pageWidth / 2,
            30,
            { align: "center" }
         );

         // Add filter info
         let filterInfo = "Filter: Semua Transaksi";
         if (
            filters.startDate ||
            filters.endDate ||
            filters.status ||
            filters.tipe
         ) {
            filterInfo = "Filter: ";
            const filterParts = [];
            if (filters.startDate)
               filterParts.push(`Dari ${filters.startDate}`);
            if (filters.endDate) filterParts.push(`Sampai ${filters.endDate}`);
            if (filters.status) filterParts.push(`Status: ${filters.status}`);
            if (filters.tipe) filterParts.push(`Tipe: ${filters.tipe}`);
            filterInfo += filterParts.join(", ");
         }
         doc.text(filterInfo, 20, 40);

         // Add summary section
         doc.setFontSize(14);
         doc.setFont("helvetica", "bold");
         doc.text("Ringkasan", 20, 55);

         doc.setFontSize(11);
         doc.setFont("helvetica", "normal");
         const summaryY = 65;
         doc.text(`Total Transaksi: ${totalTransactions}`, 20, summaryY);
         doc.text(
            `Total Pendapatan: ${formatCurrency(totalRevenue)}`,
            20,
            summaryY + 6
         );
         doc.text(`Total Item Terjual: ${totalItems}`, 20, summaryY + 12);
         doc.text(
            `Transaksi Dibatalkan: ${cancelledTransactions}`,
            20,
            summaryY + 18
         );

         if (type === "summary") {
            // For summary report only, add footer and save
            doc.setFontSize(10);
            doc.text(
               `Dibuat pada: ${new Date().toLocaleString("id-ID")}`,
               pageWidth / 2,
               pageHeight - 10,
               { align: "center" }
            );

            doc.save(
               `laporan-transaksi-${new Date().toISOString().split("T")[0]}.pdf`
            );
            toastAlert("success", "Laporan ringkasan berhasil di-generate");
            return;
         }

         // For detailed report, add transaction table
         const tableY = 90;

         // Prepare table data
         const tableData = filteredData.map((item, index) => [
            index + 1,
            item.invoice || "-",
            item.pelangan || "Tamu",
            item.status === "selesai"
               ? "Selesai"
               : item.status === "dibatalkan"
               ? "Dibatalkan"
               : item.status === "pending"
               ? "Pending"
               : "Draft",
            formatCurrency(item.grandTotal),
            item.tipe || "Cash",
            formatDate(item.createdAt, "short"),
         ]);

         // Add table using autoTable
         autoTable(doc, {
            startY: tableY,
            head: [
               [
                  "No",
                  "Invoice",
                  "Pelanggan",
                  "Status",
                  "Total",
                  "Tipe",
                  "Tanggal",
               ],
            ],
            body: tableData,
            theme: "grid",
            headStyles: {
               fillColor: [41, 128, 185],
               textColor: 255,
               fontStyle: "bold",
            },
            styles: {
               fontSize: 9,
               cellPadding: 3,
            },
            columnStyles: {
               0: { cellWidth: 10 }, // No
               1: { cellWidth: 30 }, // Invoice
               2: { cellWidth: 35 }, // Pelanggan
               3: { cellWidth: 25 }, // Status
               4: { cellWidth: 30 }, // Total
               5: { cellWidth: 25 }, // Tipe
               6: { cellWidth: 35 }, // Tanggal
            },
            margin: { left: 20, right: 20 },
         });

         // Add footer
         const finalY = doc.lastAutoTable?.finalY || tableY;
         doc.setFontSize(10);
         doc.text(
            `Dibuat pada: ${new Date().toLocaleString(
               "id-ID"
            )} | Total halaman: 1`,
            pageWidth / 2,
            finalY + 20,
            { align: "center" }
         );

         // Save PDF
         doc.save(
            `laporan-detail-transaksi-${
               new Date().toISOString().split("T")[0]
            }.pdf`
         );

         toastAlert("success", "Laporan detail berhasil di-generate");
      } catch (error) {
         console.error("Error generating PDF:", error);
         toastAlert("error", "Gagal membuat laporan PDF: " + error.message);
      } finally {
         setIsGeneratingPDF(false);
      }
   };

   // Function to generate receipt for single transaction
   const generateReceiptPDF = async (transaksi) => {
      if (typeof window === "undefined") return;

      try {
         // Dynamic import untuk menghindari SSR issues
         const { default: jsPDF } = await import("jspdf");

         const doc = new jsPDF("p", "mm", [80, 150]); // Small receipt size

         // Store name and info
         doc.setFontSize(12);
         doc.setFont("helvetica", "bold");
         doc.text("TOKO KITA", 40, 10, { align: "center" });

         doc.setFontSize(8);
         doc.setFont("helvetica", "normal");
         doc.text("Jl. Contoh No. 123, Kota", 40, 15, { align: "center" });
         doc.text("Telp: 0812-3456-7890", 40, 18, { align: "center" });

         // Receipt header
         doc.setDrawColor(0);
         doc.setLineWidth(0.2);
         doc.line(10, 22, 70, 22);

         doc.setFontSize(10);
         doc.setFont("helvetica", "bold");
         doc.text("STRUK PEMBAYARAN", 40, 28, { align: "center" });

         // Transaction details
         doc.setFontSize(8);
         doc.setFont("helvetica", "normal");
         doc.text(`Invoice: ${transaksi.invoice || "-"}`, 10, 35);
         doc.text(
            `Tanggal: ${formatDate(transaksi.createdAt, "short")}`,
            10,
            40
         );
         doc.text(`Kasir: Admin`, 10, 45);
         doc.text(`Pelanggan: ${transaksi.pelangan || "Tamu"}`, 10, 50);

         // Items header
         doc.line(10, 55, 70, 55);

         let yPos = 60;

         // Add items
         if (transaksi.items && transaksi.items.length > 0) {
            doc.setFont("helvetica", "bold");
            doc.text("ITEM", 10, yPos);
            doc.text("QTY", 45, yPos);
            doc.text("SUB", 60, yPos);
            yPos += 5;

            doc.setFont("helvetica", "normal");
            transaksi.items.forEach((item, index) => {
               if (yPos > 130) {
                  doc.addPage();
                  yPos = 20;
               }

               // Item name
               const itemName = item.produk?.nama || item.nama || "Produk";
               if (itemName.length > 25) {
                  doc.text(itemName.substring(0, 25), 10, yPos);
                  doc.text(itemName.substring(25, 50), 10, yPos + 4);
                  yPos += 8;
               } else {
                  doc.text(itemName, 10, yPos);
                  yPos += 5;
               }

               // Quantity and subtotal
               doc.text(`${item.kuantitas}`, 45, yPos - 5);
               doc.text(
                  formatCurrency(item.subtotal || item.harga * item.kuantitas),
                  60,
                  yPos - 5
               );
            });
         }

         // Summary
         yPos = Math.max(yPos, 100);
         doc.line(10, yPos, 70, yPos);
         yPos += 5;

         doc.text("Subtotal:", 40, yPos);
         doc.text(
            formatCurrency(transaksi.total || transaksi.grandTotal),
            60,
            yPos,
            { align: "right" }
         );
         yPos += 5;

         if (transaksi.diskon > 0) {
            doc.text(`Diskon (${transaksi.diskon}%):`, 40, yPos);
            doc.text(
               `-${formatCurrency((transaksi.diskon * transaksi.total) / 100)}`,
               60,
               yPos,
               { align: "right" }
            );
            yPos += 5;
         }

         doc.setFont("helvetica", "bold");
         doc.text("TOTAL:", 40, yPos);
         doc.text(formatCurrency(transaksi.grandTotal), 60, yPos, {
            align: "right",
         });

         // Footer
         yPos += 10;
         doc.setFontSize(7);
         doc.setFont("helvetica", "normal");
         doc.text("Terima kasih atas kunjungan Anda", 40, yPos, {
            align: "center",
         });
         yPos += 4;
         doc.text(
            "Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan",
            40,
            yPos,
            { align: "center" }
         );

         // Save PDF
         doc.save(`struk-${transaksi.invoice || transaksi.id}.pdf`);
         toastAlert("success", "Struk berhasil di-download");
      } catch (error) {
         console.error("Error generating receipt:", error);
         toastAlert("error", "Gagal membuat struk");
      }
   };

   return (
      <div className="space-y-4">
         {data?.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
               {/* Header with Report Controls */}
               <div className="bg-white rounded-lg border shadow-sm p-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                     <div>
                        <h2 className="text-lg font-semibold text-gray-900">
                           Laporan Transaksi
                        </h2>
                        <p className="text-sm text-gray-600">
                           Periode:{" "}
                           {formatDate(new Date().toISOString(), "short")}
                        </p>
                     </div>

                     <div className="flex flex-wrap gap-2">
                        <Button
                           variant="outline"
                           size="sm"
                           onClick={() => setShowFilterModal(true)}
                        >
                           <Filter className="h-4 w-4 mr-2" />
                           Filter
                        </Button>

                        <Button
                           variant="outline"
                           size="sm"
                           onClick={() => generatePDFReport("summary")}
                           disabled={isGeneratingPDF}
                        >
                           <FileText className="h-4 w-4 mr-2" />
                           {isGeneratingPDF ? "Generating..." : "Summary PDF"}
                        </Button>

                        <Button
                           variant="outline"
                           size="sm"
                           onClick={() => generatePDFReport("detail")}
                           disabled={isGeneratingPDF}
                        >
                           <Download className="h-4 w-4 mr-2" />
                           {isGeneratingPDF ? "Generating..." : "Detail PDF"}
                        </Button>

                        <Button
                           variant="outline"
                           size="sm"
                           onClick={() => window.print()}
                        >
                           <Printer className="h-4 w-4 mr-2" />
                           Print
                        </Button>
                     </div>
                  </div>

                  {/* Active Filters */}
                  {(filters.startDate ||
                     filters.endDate ||
                     filters.status ||
                     filters.tipe) && (
                     <div className="mt-4 flex flex-wrap gap-2">
                        {filters.startDate && (
                           <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                              Dari: {filters.startDate}
                           </span>
                        )}
                        {filters.endDate && (
                           <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                              Sampai: {filters.endDate}
                           </span>
                        )}
                        {filters.status && (
                           <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                              Status: {filters.status}
                           </span>
                        )}
                        {filters.tipe && (
                           <span className="inline-flex items-center px-3 py-1 rounded-full text-xs bg-green-100 text-green-800">
                              Tipe: {filters.tipe}
                           </span>
                        )}
                        <Button
                           variant="ghost"
                           size="sm"
                           onClick={() => setFilters({})}
                           className="text-red-600 text-xs"
                        >
                           Hapus Filter
                        </Button>
                     </div>
                  )}
               </div>

               {/* Header Stats */}
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-blue-900">
                              Total Transaksi
                           </p>
                           <p className="text-2xl font-bold text-blue-700 mt-1">
                              {totalTransactions}
                           </p>
                        </div>
                        <div className="p-3 bg-blue-100 rounded-lg">
                           <ReceiptText className="h-6 w-6 text-blue-600" />
                        </div>
                     </div>
                  </div>
                  <div className="bg-green-50 border border-green-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-green-900">
                              Total Pendapatan
                           </p>
                           <p className="text-2xl font-bold text-green-700 mt-1">
                              {formatCurrency(totalRevenue)}
                           </p>
                        </div>
                        <div className="p-3 bg-green-100 rounded-lg">
                           <DollarSign className="h-6 w-6 text-green-600" />
                        </div>
                     </div>
                  </div>
                  <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-purple-900">
                              Total Item Terjual
                           </p>
                           <p className="text-2xl font-bold text-purple-700 mt-1">
                              {totalItems}
                           </p>
                        </div>
                        <div className="p-3 bg-purple-100 rounded-lg">
                           <Package className="h-6 w-6 text-purple-600" />
                        </div>
                     </div>
                  </div>
                  <div className="bg-red-50 border border-red-100 rounded-lg p-4">
                     <div className="flex items-center justify-between">
                        <div>
                           <p className="text-sm font-medium text-red-900">
                              Transaksi Dibatalkan
                           </p>
                           <p className="text-2xl font-bold text-red-700 mt-1">
                              {cancelledTransactions}
                           </p>
                        </div>
                        <div className="p-3 bg-red-100 rounded-lg">
                           <XCircle className="h-6 w-6 text-red-600" />
                        </div>
                     </div>
                  </div>
               </div>

               {/* Transactions List */}
               <div className="bg-white rounded-lg border shadow-sm overflow-hidden print:shadow-none">
                  <div className="overflow-x-auto">
                     <table className="w-full">
                        <thead className="bg-gray-50">
                           <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 No
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Invoice
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Status
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Pelanggan
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Items
                              </th>
                              <th className="px6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Total
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Tipe
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Tanggal
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                 Aksi
                              </th>
                           </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                           {filteredData.map((item, i) => (
                              <List
                                 data={item}
                                 key={i}
                                 index={i}
                                 onGenerateReceipt={generateReceiptPDF}
                              />
                           ))}
                        </tbody>
                     </table>
                  </div>

                  {/* Pagination/Summary Footer */}
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                     <div className="flex flex-col sm:flex-row sm:items-center justify-between">
                        <div className="text-sm text-gray-700">
                           Menampilkan{" "}
                           <span className="font-medium">
                              {filteredData.length}
                           </span>{" "}
                           dari{" "}
                           <span className="font-medium">{data.length}</span>{" "}
                           transaksi
                        </div>
                        <div className="mt-2 sm:mt-0">
                           <Button
                              variant="outline"
                              size="sm"
                              onClick={() => generatePDFReport("detail")}
                              disabled={isGeneratingPDF}
                           >
                              <Download className="h-4 w-4 mr-2" />
                              {isGeneratingPDF
                                 ? "Generating..."
                                 : "Export ke PDF"}
                           </Button>
                        </div>
                     </div>
                  </div>
               </div>

               {/* Mobile View */}
               <div className="lg:hidden space-y-4">
                  {filteredData.map((item, i) => (
                     <MobileCard
                        data={item}
                        key={i}
                        onGenerateReceipt={generateReceiptPDF}
                     />
                  ))}
               </div>
            </div>
         ) : (
            <EmptyData
               title={`Data Penjualan ${
                  meta?.search ? `"${meta?.search}"` : ""
               } tidak ditemukan`}
               description="Belum ada transaksi penjualan yang tercatat"
               icon={<ReceiptText className="h-12 w-12 text-gray-400" />}
               action={
                  <Button onClick={() => setShowFilterModal(true)}>
                     <Filter className="h-4 w-4 mr-2" />
                     Terapkan Filter
                  </Button>
               }
            />
         )}

         {/* Filter Modal */}
         <FilterModal
            isOpen={showFilterModal}
            onClose={() => setShowFilterModal(false)}
            onApply={(newFilters) => setFilters(newFilters)}
            filters={filters}
         />
      </div>
   );
}

// ... List dan MobileCard component tetap sama seperti sebelumnya
// Hapus import jsPDF dan autoTable dari bagian atas file ini

function List({ data, index, onGenerateReceipt }) {
   const [isCanceling, setIsCanceling] = useState(false);
   const [isRestoring, setIsRestoring] = useState(false);

   const getStatusBadge = (status) => {
      switch (status) {
         case "selesai":
            return {
               bg: "bg-green-100",
               text: "text-green-800",
               icon: <CheckCircle className="h-3 w-3 mr-1" />,
               label: "Selesai",
            };
         case "dibatalkan":
            return {
               bg: "bg-red-100",
               text: "text-red-800",
               icon: <XCircle className="h-3 w-3 mr-1" />,
               label: "Dibatalkan",
            };
         case "pending":
            return {
               bg: "bg-yellow-100",
               text: "text-yellow-800",
               icon: <AlertCircle className="h-3 w-3 mr-1" />,
               label: "Pending",
            };
         default:
            return {
               bg: "bg-gray-100",
               text: "text-gray-800",
               icon: <AlertCircle className="h-3 w-3 mr-1" />,
               label: "Draft",
            };
      }
   };

   const getPaymentTypeColor = (type) => {
      switch (type?.toLowerCase()) {
         case "cash":
            return "bg-green-100 text-green-800";
         case "credit":
            return "bg-yellow-100 text-yellow-800";
         case "transfer":
            return "bg-blue-100 text-blue-800";
         default:
            return "bg-gray-100 text-gray-800";
      }
   };

   const statusBadge = getStatusBadge(data.status);

   const handleCancel = async () => {
      if (
         !confirm(
            `Apakah Anda yakin ingin membatalkan transaksi ${data.invoice}?`
         )
      ) {
         return;
      }

      setIsCanceling(true);
      try {
         const result = await cancelTransaksi(data.id, "dibatalkan");

         if (result.success) {
            toastAlert("success", "Transaksi berhasil dibatalkan");
            window.location.reload();
         } else {
            toastAlert(
               "error",
               result.message || "Gagal membatalkan transaksi"
            );
         }
      } catch (error) {
         console.error("Error canceling transaction:", error);
         toastAlert("error", "Terjadi kesalahan");
      } finally {
         setIsCanceling(false);
      }
   };

   const handleRestore = async () => {
      if (
         !confirm(
            `Apakah Anda yakin ingin mengembalikan transaksi ${data.invoice}?`
         )
      ) {
         return;
      }

      setIsRestoring(true);
      try {
         const result = await cancelTransaksi(data.id, "selesai");

         if (result.success) {
            toastAlert("success", "Transaksi berhasil dikembalikan");
            window.location.reload();
         } else {
            toastAlert(
               "error",
               result.message || "Gagal mengembalikan transaksi"
            );
         }
      } catch (error) {
         console.error("Error restoring transaction:", error);
         toastAlert("error", "Terjadi kesalahan");
      } finally {
         setIsRestoring(false);
      }
   };

   return (
      <tr
         className={`hover:bg-gray-50 transition-colors duration-200 print:border-b ${
            data.status === "dibatalkan" ? "bg-gray-50 opacity-75" : ""
         }`}
      >
         <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            {index + 1}
         </td>

         <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center">
               <ReceiptText className="h-5 w-5 text-gray-400 mr-2" />
               <div>
                  <div className="text-sm font-medium text-gray-900">
                     {data.invoice || "-"}
                  </div>
                  <div className="text-xs text-gray-500">
                     ID: {data.id.substring(0, 8)}...
                  </div>
               </div>
            </div>
         </td>

         <td className="px-6 py-4 whitespace-nowrap">
            <span
               className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}
            >
               {statusBadge.icon}
               {statusBadge.label}
            </span>
         </td>

         <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center">
               <User className="h-4 w-4 text-gray-400 mr-2" />
               <span className="text-sm text-gray-900">
                  {data.pelangan || "Tamu"}
               </span>
            </div>
         </td>

         <td className="px-6 py-4 whitespace-nowrap">
            <div className="flex items-center">
               <Package className="h-4 w-4 text-gray-400 mr-2" />
               <div>
                  <span className="text-sm font-medium text-gray-900">
                     {data.itemsCount || data.items?.length || 0} items
                  </span>
               </div>
            </div>
         </td>

         <td className="px-6 py-4 whitespace-nowrap">
            <div className="text-sm font-bold text-gray-900">
               {formatCurrency(data.grandTotal)}
            </div>
            {data.diskon > 0 && (
               <div className="text-xs text-red-500 line-through">
                  {formatCurrency(data.total)}
               </div>
            )}
            {data.status === "dibatalkan" && (
               <div className="text-xs text-red-500 mt-1">
                  Transaksi dibatalkan
               </div>
            )}
         </td>

         <td className="px-6 py-4 whitespace-nowrap">
            <span
               className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPaymentTypeColor(
                  data.tipe
               )}`}
            >
               <CreditCard className="h-3 w-3 mr-1" />
               {data.tipe || "Cash"}
            </span>
         </td>

         <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
            <div className="flex items-center">
               <Calendar className="h-4 w-4 mr-1" />
               {formatDate(data.createdAt, "short")}
            </div>
         </td>

         <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
            <div className="flex items-center space-x-2">
               <Button
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 hover:text-blue-900 hover:bg-blue-50 px-2 py-1"
                  onClick={() => onGenerateReceipt(data)}
                  title="Download Struk"
               >
                  <FileText className="h-3 w-3" />
               </Button>

               <Link
                  href={`/transaksi/${data.id}`}
                  className="text-blue-600 hover:text-blue-900 px-2 py-1 hover:bg-blue-50 rounded"
               >
                  Detail
               </Link>

               {data.status !== "dibatalkan" ? (
                  <>
                     <EditPenjualan id={data.id} />
                     <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-900 hover:bg-red-50 px-2 py-1"
                        onClick={handleCancel}
                        disabled={isCanceling}
                     >
                        {isCanceling ? (
                           <>
                              <XCircle className="h-3 w-3 animate-spin mr-1" />
                              Membatalkan...
                           </>
                        ) : (
                           <>
                              <XCircle className="h-3 w-3 mr-1" />
                              Batalkan
                           </>
                        )}
                     </Button>
                  </>
               ) : (
                  <Button
                     variant="ghost"
                     size="sm"
                     className="text-green-600 hover:text-green-900 hover:bg-green-50 px-2 py-1"
                     onClick={handleRestore}
                     disabled={isRestoring}
                  >
                     {isRestoring ? (
                        <>
                           <RotateCcw className="h-3 w-3 animate-spin mr-1" />
                           Mengembalikan...
                        </>
                     ) : (
                        <>
                           <RotateCcw className="h-3 w-3 mr-1" />
                           Kembalikan
                        </>
                     )}
                  </Button>
               )}
            </div>
         </td>
      </tr>
   );
}

function MobileCard({ data, onGenerateReceipt }) {
   const [isCanceling, setIsCanceling] = useState(false);
   const [isRestoring, setIsRestoring] = useState(false);

   const getStatusBadge = (status) => {
      switch (status) {
         case "selesai":
            return {
               bg: "bg-green-100",
               text: "text-green-800",
               icon: <CheckCircle className="h-3 w-3 mr-1" />,
               label: "Selesai",
            };
         case "dibatalkan":
            return {
               bg: "bg-red-100",
               text: "text-red-800",
               icon: <XCircle className="h-3 w-3 mr-1" />,
               label: "Dibatalkan",
            };
         case "pending":
            return {
               bg: "bg-yellow-100",
               text: "text-yellow-800",
               icon: <AlertCircle className="h-3 w-3 mr-1" />,
               label: "Pending",
            };
         default:
            return {
               bg: "bg-gray-100",
               text: "text-gray-800",
               icon: <AlertCircle className="h-3 w-3 mr-1" />,
               label: "Draft",
            };
      }
   };

   const getPaymentTypeColor = (type) => {
      switch (type?.toLowerCase()) {
         case "cash":
            return "bg-green-100 text-green-800";
         case "credit":
            return "bg-yellow-100 text-yellow-800";
         case "transfer":
            return "bg-blue-100 text-blue-800";
         default:
            return "bg-gray-100 text-gray-800";
      }
   };

   const statusBadge = getStatusBadge(data.status);

   const handleCancel = async () => {
      if (
         !confirm(
            `Apakah Anda yakin ingin membatalkan transaksi ${data.invoice}?`
         )
      ) {
         return;
      }

      setIsCanceling(true);
      try {
         const result = await cancelTransaksi(data.id, "dibatalkan");

         if (result.success) {
            toastAlert("success", "Transaksi berhasil dibatalkan");
            window.location.reload();
         } else {
            toastAlert(
               "error",
               result.message || "Gagal membatalkan transaksi"
            );
         }
      } catch (error) {
         console.error("Error canceling transaction:", error);
         toastAlert("error", "Terjadi kesalahan");
      } finally {
         setIsCanceling(false);
      }
   };

   const handleRestore = async () => {
      if (
         !confirm(
            `Apakah Anda yakin ingin mengembalikan transaksi ${data.invoice}?`
         )
      ) {
         return;
      }

      setIsRestoring(true);
      try {
         const result = await cancelTransaksi(data.id, "selesai");

         if (result.success) {
            toastAlert("success", "Transaksi berhasil dikembalikan");
            window.location.reload();
         } else {
            toastAlert(
               "error",
               result.message || "Gagal mengembalikan transaksi"
            );
         }
      } catch (error) {
         console.error("Error restoring transaction:", error);
         toastAlert("error", "Terjadi kesalahan");
      } finally {
         setIsRestoring(false);
      }
   };

   return (
      <div
         className={`bg-white rounded-lg border shadow-sm p-4 hover:shadow-md transition-shadow duration-300 ${
            data.status === "dibatalkan" ? "bg-gray-50 opacity-75" : ""
         }`}
      >
         <div className="flex justify-between items-start mb-3">
            <div className="flex-1">
               <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center">
                     <ReceiptText className="h-4 w-4 text-gray-400 mr-2" />
                     <h3 className="font-semibold text-gray-900">
                        {data.invoice || "No Invoice"}
                     </h3>
                  </div>
                  <div className="flex items-center gap-2">
                     <Button
                        variant="ghost"
                        size="sm"
                        className="p-1"
                        onClick={() => onGenerateReceipt(data)}
                        title="Download Struk"
                     >
                        <FileText className="h-3 w-3 text-blue-600" />
                     </Button>
                     <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}
                     >
                        {statusBadge.icon}
                        {statusBadge.label}
                     </span>
                  </div>
               </div>
               <div className="flex items-center text-sm text-gray-500">
                  <Calendar className="h-3 w-3 mr-1" />
                  {formatDate(data.createdAt, "short")}
               </div>
            </div>
         </div>

         <div className="space-y-2 mb-4">
            <div className="flex items-center text-sm">
               <User className="h-4 w-4 text-gray-400 mr-2" />
               <span className="text-gray-700">{data.pelangan || "Tamu"}</span>
            </div>

            <div className="flex items-center text-sm">
               <Package className="h-4 w-4 text-gray-400 mr-2" />
               <span className="text-gray-700">
                  {data.itemsCount || data.items?.length || 0} items •{" "}
                  {data.totalItems ||
                     data.items?.reduce(
                        (sum, item) => sum + item.kuantitas,
                        0
                     ) ||
                     0}{" "}
                  pcs
               </span>
            </div>

            <div className="flex items-center text-sm">
               <DollarSign className="h-4 w-4 text-gray-400 mr-2" />
               <div>
                  <span
                     className={`font-bold ${
                        data.status === "dibatalkan"
                           ? "text-red-600"
                           : "text-gray-900"
                     }`}
                  >
                     {formatCurrency(data.grandTotal)}
                  </span>
                  {data.diskon > 0 && (
                     <span className="text-xs text-red-500 ml-2 line-through">
                        {formatCurrency(data.total)}
                     </span>
                  )}
               </div>
            </div>

            <div className="flex items-center text-sm">
               <CreditCard className="h-4 w-4 text-gray-400 mr-2" />
               <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getPaymentTypeColor(
                     data.tipe
                  )}`}
               >
                  {data.tipe || "Cash"}
               </span>
            </div>
         </div>

         <div className="flex justify-between items-center pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-500">
               ID: {data.id.substring(0, 8)}...
            </span>
            <div className="flex items-center space-x-2">
               <Link
                  href={`/transaksi/${data.id}`}
                  className="text-sm text-blue-600 hover:text-blue-900 px-3 py-1 border border-blue-200 rounded-lg hover:bg-blue-50"
               >
                  Detail
               </Link>

               {data.status !== "dibatalkan" ? (
                  <>
                     <EditPenjualan id={data.id} />
                     <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-900 hover:bg-red-50 px-2 py-1 text-sm"
                        onClick={handleCancel}
                        disabled={isCanceling}
                     >
                        {isCanceling ? (
                           <>
                              <XCircle className="h-3 w-3 animate-spin mr-1" />
                              ...
                           </>
                        ) : (
                           <>
                              <XCircle className="h-3 w-3 mr-1" />
                              Batalkan
                           </>
                        )}
                     </Button>
                  </>
               ) : (
                  <Button
                     variant="ghost"
                     size="sm"
                     className="text-green-600 hover:text-green-900 hover:bg-green-50 px-2 py-1 text-sm"
                     onClick={handleRestore}
                     disabled={isRestoring}
                  >
                     {isRestoring ? (
                        <>
                           <RotateCcw className="h-3 w-3 animate-spin mr-1" />
                           ...
                        </>
                     ) : (
                        <>
                           <RotateCcw className="h-3 w-3 mr-1" />
                           Kembalikan
                        </>
                     )}
                  </Button>
               )}
            </div>
         </div>
      </div>
   );
}
