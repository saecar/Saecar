<?php

namespace App\Enums;

enum AchievementType: string
{
    case Certificate = 'Certificate';
    case Award = 'Award';
    case Course = 'Course';

    public function label(): string
    {
        return match ($this) {
            self::Certificate => 'Sertifikat',
            self::Award => 'Penghargaan',
            self::Course => 'Pelatihan / Kursus',
        };
    }
}
