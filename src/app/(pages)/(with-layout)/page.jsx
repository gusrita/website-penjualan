import { ProductByCategory, MostPopular } from "@/components/produk";

export default async function Page() {
   return (
      <div className="-mt-6 md:-mt-25">
         <MostPopular />
         <ProductByCategory />
      </div>
   );
}
