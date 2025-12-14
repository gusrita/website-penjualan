import { getProduk } from "@/lib/query";
import Data from "./data";
import { withMetadata } from "@/lib/metadata";
import { TambahProduk } from "@/components/button/form-produk";
import SearchBar from "@/components/search-bar";

export const generateMetadata = withMetadata("Produk");

export default async function Page({ searchParams }) {
   const { search, page, limit, kategori } = await searchParams;

   const query = await getProduk({ search, page, limit, kategori });

   return (
      <div className="max-w-6xl mx-auto w-full space-y-4 p-4">
         <div className="flex justify-between gap-4">
            <h1 className="text-xl">Produk</h1>
            <TambahProduk />
         </div>
         <div>{kategori && `Kategori : ${kategori}`} </div>
         <SearchBar />
         <Data query={query} />
      </div>
   );
}
