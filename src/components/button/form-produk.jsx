"use client";

import { useAuthStore } from "@/store/auth";
import { Button, buttonVariants } from "../ui/button";
import Link from "next/link";
import { PencilIcon, TrashIcon } from "lucide-react";

export function TambahProduk() {
   const { isLoggedIn } = useAuthStore();

   if (!isLoggedIn) return null;

   return (
      <Link href="/produk/new/form" className={buttonVariants()}>
         Tambah
      </Link>
   );
}

export function EditProduk({ id }) {
   const { isLoggedIn } = useAuthStore();

   if (!isLoggedIn) return null;

   return (
      <Link
         href={`/produk/${id}/form`}
         className={buttonVariants({ variant: "outline", size: "icon" })}
      >
         <PencilIcon className="size-4" />
      </Link>
   );
}

export function HapusProduk({ onClick, disabled }) {
   const { isLoggedIn } = useAuthStore();

   if (!isLoggedIn) return null;

   return (
      <Button
         variant="destructive"
         size="icon"
         onClick={onClick}
         disabled={disabled}
      >
         <TrashIcon className="size-4" />
      </Button>
   );
}
