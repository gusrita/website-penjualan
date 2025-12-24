import { EditProduk } from "@/components/button/form-produk";
import MapEmbed from "@/components/map";
import { getProduk, getProdukById } from "@/lib/query";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getProdukMetadata } from "@/lib/metadata";
import FormKomentar from "./form-komentar";
import { format } from "date-fns";
import { numberFormat } from "@/lib/formater";

export async function generateMetadata({ params }) {
   const { id } = await params;
   return await getProdukMetadata(id);
}

export async function generateStaticParams() {
   const res = await getProduk({ limit: 10 });
   const { data = [] } = res;
   return data.map((dt) => ({
      id: dt.id.toString(),
   }));
}

export default async function Page({ params }) {
   const { id } = await params;
   const data = await getProdukById(id, "add-view");

   if (!data) {
      notFound();
   }

   return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
         {/* Header Section */}
         <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
            <div className="flex-1">
               <div className="flex items-center gap-3 mb-3">
                  {data.kategori && (
                     <Link
                        href={`/kategori/${data.kategori.slug}`}
                        className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium hover:bg-blue-200 transition-colors"
                     >
                        {data.kategori.nama}
                     </Link>
                  )}
               </div>
               <h1 className="text-3xl lg:text-4xl font-bold mb-2">
                  {data.nama}
               </h1>
            </div>
            <EditProduk id={data.id} />
         </div>

         {/* Gallery Section */}
         {data.images && data.images.length > 0 && (
            <div className="mb-8">
               {data.images.length === 1 ? (
                  // Single Image
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden">
                     <Image
                        src={data.images[0]?.imageUrl}
                        alt={data.nama}
                        fill
                        className="object-cover"
                        priority
                     />
                  </div>
               ) : (
                  // Multiple Images Grid
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                     {data.images.map((dt, index) => (
                        <div
                           key={index}
                           className="relative aspect-video rounded-xl overflow-hidden"
                        >
                           <Image
                              src={dt.imageUrl}
                              alt={`${data.nama} - Gambar ${index + 1}`}
                              fill
                              sizes="100%"
                              className="object-cover hover:scale-105 transition-transform duration-300"
                           />
                        </div>
                     ))}
                  </div>
               )}
            </div>
         )}

         {/* Content Grid */}
         <div className="grid gap-8">
            {/* Main Content */}
            <div className="space-y-6">
               {/* Description */}
               <section className="bg-card rounded-2xl p-6 shadow-sm border">
                  <h2 className="text-xl font-semibold mb-4">Deskripsi</h2>
                  <div className="prose prose-lg max-w-none text-foreground/80 leading-relaxed">
                     {data.deskripsi ? (
                        <p className="whitespace-pre-line">{data.deskripsi}</p>
                     ) : (
                        <p className="text-gray-500 italic">
                           Tidak ada deskripsi tersedia.
                        </p>
                     )}
                  </div>
               </section>

               {/* Additional Information */}
               {data.harga && (
                  <section className="bg-card rounded-2xl p-6 shadow-sm border border-gray-100">
                     <h2 className="text-xl font-semibold text-gray-900 mb-4">
                        Informasi Tambahan
                     </h2>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                           <h3 className="font-medium text-gray-900 mb-2">
                              Harga
                           </h3>
                           <p className="text-lg font-semibold text-blue-600">
                              {numberFormat(data.harga)}
                           </p>
                        </div>{" "}
                        <div>
                           <h3 className="font-medium text-gray-900 mb-2">
                              Stock
                           </h3>
                           <p className="text-lg font-semibold text-blue-600">
                              {numberFormat(data.stock)}
                           </p>
                        </div>
                     </div>
                  </section>
               )}
            </div>
         </div>
      </div>
   );
}
