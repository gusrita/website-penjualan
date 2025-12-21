import { requiredEmail, requiredField } from "@/lib/validator";
import { z } from "zod";

export const Schema = z.object({
   produkId: requiredField("Produk"),
   nama: requiredField("Nama"),
   email: requiredEmail("Email"),
   komentar: requiredField("Komentar"),
});
