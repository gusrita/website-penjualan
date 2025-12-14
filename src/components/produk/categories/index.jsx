import { getCategories } from "@/lib/query";
import Data from "./data";

export async function ProductByCategory() {
   const query = await getCategories({});

   return <Data query={query} />;
}
