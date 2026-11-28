<?php

namespace App\Enums;

enum AddonPricingMode: string
{
    case Fixed = 'fixed';
    case Percentage = 'percentage';
}
