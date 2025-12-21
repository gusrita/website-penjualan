// app/page.tsx - Halaman Home/Public Landing Page
import Link from "next/link";
import {
   ShoppingCart,
   BarChart3,
   Users,
   Shield,
   Zap,
   Clock,
   Smartphone,
   Cloud,
   Package,
   TrendingUp,
   CheckCircle,
   ArrowRight,
} from "lucide-react";

export default function HomePage() {
   const features = [
      {
         icon: <ShoppingCart className="h-6 w-6" />,
         title: "Transaksi Real-time",
         description: "Input penjualan langsung dengan sistem yang responsif",
      },
      {
         icon: <Package className="h-6 w-6" />,
         title: "Manajemen Stok",
         description: "Pantau stok produk secara otomatis",
      },
      {
         icon: <BarChart3 className="h-6 w-6" />,
         title: "Analisis Mendalam",
         description: "Dashboard dengan insight bisnis yang actionable",
      },
      {
         icon: <Shield className="h-6 w-6" />,
         title: "Keamanan Data",
         description: "Enkripsi end-to-end untuk data sensitif",
      },
      {
         icon: <Smartphone className="h-6 w-6" />,
         title: "Mobile Friendly",
         description: "Akses dari semua perangkat",
      },
      {
         icon: <Cloud className="h-6 w-6" />,
         title: "Cloud Sync",
         description: "Data tersinkronisasi otomatis",
      },
   ];

   const testimonials = [
      {
         name: "Budi Santoso",
         role: "Pemilik Toko Sembako",
         text: "Sistem ini sangat membantu! Transaksi lebih cepat 70%.",
         rating: 5,
      },
      {
         name: "Sari Dewi",
         role: "Manajer Minimarket",
         text: "Analisis penjualan yang detail membantu keputusan bisnis.",
         rating: 5,
      },
      {
         name: "Ahmad Fauzi",
         role: "Pemilik Warung Elektronik",
         text: "Interface yang sederhana namun powerful. Sangat direkomendasikan!",
         rating: 5,
      },
   ];

   return (
      <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
         {/* Navigation */}
         {/* <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b">
            <div className="container mx-auto px-4 py-4">
               <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                     <div className="bg-blue-600 p-2 rounded-lg">
                        <ShoppingCart className="h-6 w-6 text-white" />
                     </div>
                     <span className="text-xl font-bold text-gray-900">
                        ShopFlow
                     </span>
                  </div>

                  <div className="hidden md:flex items-center space-x-8">
                     <Link
                        href="#features"
                        className="text-gray-600 hover:text-blue-600 transition"
                     >
                        Fitur
                     </Link>
                     <Link
                        href="#testimonials"
                        className="text-gray-600 hover:text-blue-600 transition"
                     >
                        Testimoni
                     </Link>
                     <Link
                        href="#pricing"
                        className="text-gray-600 hover:text-blue-600 transition"
                     >
                        Harga
                     </Link>
                  </div>

                  <div className="flex items-center space-x-4">
                     <Link
                        href="/login"
                        className="px-4 py-2 text-blue-600 hover:text-blue-700 transition"
                     >
                        Masuk
                     </Link>
                     <Link
                        href="/dashboard"
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-sm"
                     >
                        Dashboard
                     </Link>
                  </div>
               </div>
            </div>
         </nav> */}

         {/* Hero Section */}
         <section className="container mx-auto px-4 py-16 md:py-24">
            <div className="max-w-4xl mx-auto text-center">
               <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
                  Kelola Penjualan Toko
                  <span className="block text-blue-600">
                     Lebih Mudah & Efisien
                  </span>
               </h1>
               <p className="text-xl text-gray-600 mb-10">
                  Sistem rekap penjualan modern untuk UMKM. Pantau transaksi,
                  analisis performa, dan tumbuhkan bisnis Anda.
               </p>
               <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link
                     href="/register"
                     className="inline-flex items-center justify-center px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition shadow-md"
                  >
                     Mulai Gratis 14 Hari
                     <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                  <Link
                     href="#demo"
                     className="inline-flex items-center justify-center px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg border border-blue-200 hover:bg-blue-50 transition"
                  >
                     <Zap className="mr-2 h-5 w-5" />
                     Lihat Demo
                  </Link>
               </div>
            </div>
         </section>

         {/* Features Section */}
         <section id="features" className="container mx-auto px-4 py-16">
            <div className="text-center mb-12">
               <h2 className="text-3xl font-bold text-gray-900 mb-4">
                  Fitur Unggulan
               </h2>
               <p className="text-gray-600 max-w-2xl mx-auto">
                  Semua yang Anda butuhkan untuk mengelola toko dalam satu
                  platform
               </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {features.map((feature, index) => (
                  <div
                     key={index}
                     className="bg-white p-6 rounded-xl border border-gray-200 hover:border-blue-300 hover:shadow-lg transition-all"
                  >
                     <div className="bg-blue-100 p-3 rounded-lg w-fit mb-4">
                        <div className="text-blue-600">{feature.icon}</div>
                     </div>
                     <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {feature.title}
                     </h3>
                     <p className="text-gray-600">{feature.description}</p>
                  </div>
               ))}
            </div>
         </section>

         {/* Stats Section */}
         <section className="bg-blue-50 py-16">
            <div className="container mx-auto px-4">
               <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                  <div className="text-center">
                     <div className="text-3xl font-bold text-blue-600 mb-2">
                        500+
                     </div>
                     <div className="text-gray-700">Toko Terdaftar</div>
                  </div>
                  <div className="text-center">
                     <div className="text-3xl font-bold text-blue-600 mb-2">
                        45%
                     </div>
                     <div className="text-gray-700">Peningkatan Efisiensi</div>
                  </div>
                  <div className="text-center">
                     <div className="text-3xl font-bold text-blue-600 mb-2">
                        99.9%
                     </div>
                     <div className="text-gray-700">Uptime Sistem</div>
                  </div>
                  <div className="text-center">
                     <div className="text-3xl font-bold text-blue-600 mb-2">
                        24/7
                     </div>
                     <div className="text-gray-700">Support Teknis</div>
                  </div>
               </div>
            </div>
         </section>

         {/* Testimonials */}
         <section id="testimonials" className="container mx-auto px-4 py-16">
            <div className="text-center mb-12">
               <h2 className="text-3xl font-bold text-gray-900 mb-4">
                  Dipercaya Pemilik Toko
               </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               {testimonials.map((testimonial, index) => (
                  <div
                     key={index}
                     className="bg-white p-6 rounded-xl border border-gray-200"
                  >
                     <div className="flex items-center mb-4">
                        {[...Array(testimonial.rating)].map((_, i) => (
                           <svg
                              key={i}
                              className="w-5 h-5 text-yellow-400"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                           >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                           </svg>
                        ))}
                     </div>
                     <p className="text-gray-700 mb-4 italic">
                        {testimonial.text}
                     </p>
                     <div>
                        <div className="font-semibold text-gray-900">
                           {testimonial.name}
                        </div>
                        <div className="text-sm text-gray-600">
                           {testimonial.role}
                        </div>
                     </div>
                  </div>
               ))}
            </div>
         </section>

         {/* CTA Section */}
         <section className="bg-linear-to-r from-blue-600 to-indigo-600 text-white py-16">
            <div className="container mx-auto px-4 text-center">
               <h2 className="text-3xl font-bold mb-6">
                  Siap Mengoptimalkan Bisnis Toko Anda?
               </h2>
               <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
                  Bergabunglah dengan ratusan pemilik toko yang sudah merasakan
                  kemudahan
               </p>
               <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link
                     href="/register"
                     className="px-8 py-3 bg-white text-blue-600 font-semibold rounded-lg hover:bg-gray-100 transition"
                  >
                     Mulai Sekarang - Gratis 14 Hari!
                  </Link>
                  <Link
                     href="/demo"
                     className="px-8 py-3 bg-transparent border-2 border-white text-white font-semibold rounded-lg hover:bg-white/10 transition"
                  >
                     Jadwalkan Demo
                  </Link>
               </div>
            </div>
         </section>

         {/* Footer */}
         <footer className="bg-gray-900 text-white py-12">
            <div className="container mx-auto px-4">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                  <div>
                     <div className="flex items-center space-x-2 mb-4">
                        <ShoppingCart className="h-6 w-6" />
                        <span className="text-xl font-bold">ShopFlow</span>
                     </div>
                     <p className="text-gray-400 text-sm">
                        Solusi modern untuk manajemen penjualan toko.
                     </p>
                  </div>

                  <div>
                     <h4 className="font-semibold mb-4">Produk</h4>
                     <ul className="space-y-2 text-gray-400">
                        <li>
                           <Link href="/features">Fitur</Link>
                        </li>
                        <li>
                           <Link href="/pricing">Harga</Link>
                        </li>
                        <li>
                           <Link href="/integrations">Integrasi</Link>
                        </li>
                     </ul>
                  </div>

                  <div>
                     <h4 className="font-semibold mb-4">Perusahaan</h4>
                     <ul className="space-y-2 text-gray-400">
                        <li>
                           <Link href="/about">Tentang</Link>
                        </li>
                        <li>
                           <Link href="/blog">Blog</Link>
                        </li>
                        <li>
                           <Link href="/careers">Karir</Link>
                        </li>
                     </ul>
                  </div>

                  <div>
                     <h4 className="font-semibold mb-4">Kontak</h4>
                     <ul className="space-y-2 text-gray-400">
                        <li>support@shopflow.id</li>
                        <li>+62 812-3456-7890</li>
                        <li>08:00 - 17:00 WIB</li>
                     </ul>
                  </div>
               </div>

               <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-500 text-sm">
                  <p>
                     &copy; {new Date().getFullYear()} ShopFlow. All rights
                     reserved.
                  </p>
               </div>
            </div>
         </footer>
      </div>
   );
}
