<?php

namespace App\Enums;

enum ProjectCategory: string
{
    case Iot = 'iot';
    case Game = 'game';
    case Web = 'web';
    case WebFrontend = 'web-frontend';
    case WebBackend = 'web-backend';
    case WebFullstack = 'web-fullstack';

    public function label(): string
    {
        return match ($this) {
            self::Iot => 'IoT & Embedded',
            self::Game => 'Game Development',
            self::Web => 'Web Application',
            self::WebFrontend => 'Web Frontend',
            self::WebBackend => 'Web Backend & API',
            self::WebFullstack => 'Web Fullstack',
        };
    }
}
