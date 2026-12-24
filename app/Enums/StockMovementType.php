<?php

namespace App\Enums;

enum StockMovementType: string
{
    case Received = 'masuk';
    case Reserved = 'dipesan';
    case Released = 'dilepas';
    case Poured = 'dituang';
    case Adjusted = 'koreksi';
}
