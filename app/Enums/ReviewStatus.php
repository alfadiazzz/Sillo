<?php

namespace App\Enums;

enum ReviewStatus: string
{
    case Waiting = 'menunggu';
    case Shown = 'tampil';
    case Rejected = 'ditolak';
}
