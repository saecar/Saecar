<?php

namespace App\Enums;

enum ChatRoomStatus: string
{
    case Open = 'open';
    case Resolved = 'resolved';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Open => 'Aktif',
            self::Resolved => 'Selesai',
            self::Archived => 'Diarsipkan',
        };
    }
}
