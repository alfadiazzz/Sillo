<?php

namespace App\Enums;

/** Hanya dua alasan ini. Ulasan yang kurang bagus tetap ditampilkan. */
enum RejectReason: string
{
    case Spam = 'spam';
    case Abusive = 'kata_kasar';
}
