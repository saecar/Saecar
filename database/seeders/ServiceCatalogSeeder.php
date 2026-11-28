<?php

namespace Database\Seeders;

use App\Enums\AddonCategory;
use App\Enums\AddonPricingMode;
use App\Enums\ServicePriceType;
use App\Models\ServiceAddon;
use App\Models\ServicePackage;
use Illuminate\Database\Seeder;

class ServiceCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $packages = [
            [
                'name' => 'Landing Page Profesional',
                'slug' => 'landing-page-profesional',
                'tagline' => 'Halaman promosi cepat, responsif, dan SEO-friendly untuk produk atau bisnis.',
                'description' => 'Cocok untuk UMKM, produk digital, event, dan profil personal dengan performa tinggi.',
                'base_price' => 1500000,
                'price_type' => ServicePriceType::Fixed,
                'estimated_days_min' => 3,
                'estimated_days_max' => 5,
                'features' => [
                    'Desain responsif mobile & desktop',
                    'Optimasi SEO dasar & metadata OpenGraph',
                    'Integrasi tombol kontak WhatsApp / form',
                    'Deploy ke server & setup SSL',
                ],
                'is_popular' => false,
                'is_active' => true,
                'sort_order' => 1,
            ],
            [
                'name' => 'Company Profile & CMS',
                'slug' => 'company-profile-cms',
                'tagline' => 'Website perusahaan modern lengkap dengan panel admin untuk kelola konten sendiri.',
                'description' => 'Dilengkapi dashboard manajemen artikel, layanan, galeri, serta formulir kontak.',
                'base_price' => 3500000,
                'price_type' => ServicePriceType::StartingFrom,
                'estimated_days_min' => 7,
                'estimated_days_max' => 12,
                'features' => [
                    'Multi-halaman (Home, Tentang, Layanan, Portofolio, Kontak)',
                    'Admin Dashboard untuk update konten mandiri',
                    'Optimasi kecepatan & keamanan dasar',
                    'Garansi maintenance 30 hari',
                ],
                'is_popular' => true,
                'is_active' => true,
                'sort_order' => 2,
            ],
            [
                'name' => 'Custom Web App (Laravel)',
                'slug' => 'custom-web-app-laravel',
                'tagline' => 'Aplikasi web bisnis custom dengan database relasional, API, dan role akses.',
                'description' => 'Solusi sistem informasi, SaaS MVP, portal internal, atau platform berbasis Laravel & PostgreSQL.',
                'base_price' => 6500000,
                'price_type' => ServicePriceType::StartingFrom,
                'estimated_days_min' => 14,
                'estimated_days_max' => 25,
                'features' => [
                    'Arsitektur Laravel + PostgreSQL terstruktur',
                    'Autentikasi & manajemen hak akses multi-role',
                    'REST API terstandar & dokumentasi endpoint',
                    'Automated testing & CI-ready codebase',
                ],
                'is_popular' => false,
                'is_active' => true,
                'sort_order' => 3,
            ],
        ];

        foreach ($packages as $package) {
            ServicePackage::query()->updateOrCreate(
                ['slug' => $package['slug']],
                $package,
            );
        }

        $addons = [
            [
                'name' => 'Login OAuth (Google & GitHub)',
                'slug' => 'oauth-google-github',
                'category' => AddonCategory::Feature,
                'description' => 'Autentikasi instan menggunakan akun Google dan GitHub.',
                'pricing_mode' => AddonPricingMode::Fixed,
                'price_value' => 500000,
                'extra_days' => 1,
                'sort_order' => 1,
            ],
            [
                'name' => 'Integrasi Payment Gateway',
                'slug' => 'payment-gateway',
                'category' => AddonCategory::Integration,
                'description' => 'Integrasi Midtrans / Xendit lengkap dengan verifikasi webhook otomatis.',
                'pricing_mode' => AddonPricingMode::Fixed,
                'price_value' => 1250000,
                'extra_days' => 3,
                'sort_order' => 2,
            ],
            [
                'name' => 'Realtime Chat / Notifikasi WebSocket',
                'slug' => 'realtime-websocket',
                'category' => AddonCategory::Feature,
                'description' => 'Fitur chat atau notifikasi real-time menggunakan Laravel Reverb.',
                'pricing_mode' => AddonPricingMode::Fixed,
                'price_value' => 1000000,
                'extra_days' => 3,
                'sort_order' => 3,
            ],
            [
                'name' => 'Setup Server VPS, Docker & SSL',
                'slug' => 'setup-vps-docker-ssl',
                'category' => AddonCategory::Infrastructure,
                'description' => 'Konfigurasi server produksi mandiri, Nginx, HTTPS SSL, queue worker, dan backup DB.',
                'pricing_mode' => AddonPricingMode::Fixed,
                'price_value' => 750000,
                'extra_days' => 1,
                'sort_order' => 4,
            ],
            [
                'name' => 'Pengerjaan Prioritas (Express)',
                'slug' => 'pengerjaan-prioritas-express',
                'category' => AddonCategory::Speed,
                'description' => 'Percepatan jadwal pengerjaan dengan alokasi slot prioritas (+25% dari paket dasar).',
                'pricing_mode' => AddonPricingMode::Percentage,
                'price_value' => 25,
                'extra_days' => 0,
                'sort_order' => 5,
            ],
        ];

        foreach ($addons as $addon) {
            ServiceAddon::query()->updateOrCreate(
                ['slug' => $addon['slug']],
                $addon,
            );
        }
    }
}
