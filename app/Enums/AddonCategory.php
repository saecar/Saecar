<?php

namespace App\Enums;

enum AddonCategory: string
{
    case Feature = 'fitur';
    case Integration = 'integrasi';
    case Infrastructure = 'infrastruktur';
    case Speed = 'kecepatan';

    public function label(): string
    {
        return match ($this) {
            self::Feature => 'Fitur Tambahan',
            self::Integration => 'Integrasi Eksternal',
            self::Infrastructure => 'Server & Infrastruktur',
            self::Speed => 'Prioritas Pengerjaan',
        };
    }
}
