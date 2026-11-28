<?php

namespace App\Enums;

enum OAuthProvider: string
{
    case Google = 'google';
    case Github = 'github';

    public function label(): string
    {
        return match ($this) {
            self::Google => 'Google',
            self::Github => 'GitHub',
        };
    }
}
