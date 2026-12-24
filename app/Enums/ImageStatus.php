<?php

namespace App\Enums;

enum ImageStatus: string
{
    case Pending = 'menunggu';
    case Ready = 'siap';
    case Failed = 'gagal';
}
