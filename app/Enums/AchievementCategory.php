<?php

namespace App\Enums;

enum AchievementCategory: string
{
    case Tech = 'Tech';
    case Education = 'Education';
    case Competition = 'Competition';
    case Other = 'Other';

    public function label(): string
    {
        return match ($this) {
            self::Tech => 'Teknologi',
            self::Education => 'Pendidikan',
            self::Competition => 'Kompetisi',
            self::Other => 'Lainnya',
        };
    }
}
