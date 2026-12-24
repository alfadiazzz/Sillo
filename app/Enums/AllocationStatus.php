<?php

namespace App\Enums;

enum AllocationStatus: string
{
    case Reserved = 'dipesan';
    case Poured = 'dituang';
    case Released = 'dilepas';
}
