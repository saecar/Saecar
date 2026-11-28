<?php

namespace App\Enums;

enum ServicePriceType: string
{
    case Fixed = 'fixed';
    case StartingFrom = 'starting_from';
    case Custom = 'custom';

    public function label(): string
    {
        return match ($this) {
            self::Fixed => 'Harga Tetap',
            self::StartingFrom => 'Mulai Dari',
            self::Custom => 'Menyesuaikan Kebutuhan',
        };
    }
}
