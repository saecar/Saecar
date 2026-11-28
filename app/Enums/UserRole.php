<?php

namespace App\Enums;

enum UserRole: string
{
    case Owner = 'owner';
    case Client = 'client';

    public function label(): string
    {
        return match ($this) {
            self::Owner => 'Pemilik',
            self::Client => 'Klien',
        };
    }
}
