<?php

namespace App\Enums;

enum QuotationStatus: string
{
    case Draft = 'draft';
    case Discussing = 'discussing';
    case Approved = 'approved';
    case Rejected = 'rejected';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draf',
            self::Discussing => 'Sedang Didiskusikan',
            self::Approved => 'Disetujui',
            self::Rejected => 'Ditolak',
        };
    }
}
