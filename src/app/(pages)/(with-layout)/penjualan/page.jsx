import Data from "./data";
import { withMetadata } from "@/lib/metadata";
import SearchBar from "@/components/search-bar";
import { TambahPenjualan } from "@/components/button/form-penjualan";
import { getTransaksi } from "@/lib/query";

export const generateMetadata = withMetadata("Penjualan");

export default async function Page({ searchParams }) {
   const { search, page, limit } = await searchParams;

   const query = await getTransaksi({ search, page, limit, tipe: "Penjualan" });

   return (
      <div className="max-w-7xl mx-auto w-full space-y-4 p-4">
         <div className="flex justify-between gap-4">
            <h1 className="text-xl">Penjualan</h1>
            <TambahPenjualan />
         </div>
         <SearchBar />
         <Data query={query} />
      </div>
   );
}
