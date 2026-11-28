<?php

namespace App\Enums;

enum SyncTriggerSource: string
{
    case Studio = 'studio';
    case Webhook = 'webhook';
    case Cron = 'cron';
    case Manual = 'manual';
}
