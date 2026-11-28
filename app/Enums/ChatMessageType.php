<?php

namespace App\Enums;

enum ChatMessageType: string
{
    case Text = 'text';
    case QuotationCard = 'quotation_card';
    case System = 'system';
}
